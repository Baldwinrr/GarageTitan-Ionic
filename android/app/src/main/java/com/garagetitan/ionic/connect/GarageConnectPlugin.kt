package com.garagetitan.ionic.connect

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.location.LocationManager
import android.net.Uri
import android.net.wifi.WifiManager
import android.net.wifi.WpsInfo
import android.net.wifi.p2p.WifiP2pConfig
import android.net.wifi.p2p.WifiP2pDevice
import android.net.wifi.p2p.WifiP2pManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.net.InetAddress
import java.net.SocketTimeoutException
import java.util.concurrent.Executors

@CapacitorPlugin(
    name = "GarageConnect",
    permissions = [
        Permission(alias = "nearby", strings = [Manifest.permission.NEARBY_WIFI_DEVICES]),
        Permission(alias = "legacyLocation", strings = [Manifest.permission.ACCESS_FINE_LOCATION]),
        Permission(alias = "legacyCoarse", strings = [Manifest.permission.ACCESS_COARSE_LOCATION]),
        Permission(alias = "localNetwork", strings = ["android.permission.ACCESS_LOCAL_NETWORK"])
    ]
)
// Capacitor checks version-dependent runtime permissions. Wi-Fi calls are guarded
// again at asynchronous boundaries because Android can revoke access mid-session.
@SuppressLint("MissingPermission")
class GarageConnectPlugin : Plugin() {
    private val main = Handler(Looper.getMainLooper())
    private val executor = Executors.newSingleThreadExecutor()
    private val manager by lazy { context.getSystemService(WifiP2pManager::class.java) }
    private var channel: WifiP2pManager.Channel? = null
    private var receiverRegistered = false
    private var phase = "idle"
    private var role: String? = null
    private var message = ""
    private var epoch = 0
    private var ownsOperation = false
    private var ownerAddress: InetAddress? = null
    private var partner = ""
    private var device = ""
    private var peers = emptyList<WifiP2pDevice>()
    private var offer: Ficha? = null
    private var session: DirectSession? = null
    private var expectedPeer = ""

    private val updates = object : BroadcastReceiver() {
        override fun onReceive(c: Context, intent: Intent) {
            if (role == null) return
            when (intent.action) {
                WifiP2pManager.WIFI_P2P_PEERS_CHANGED_ACTION -> refreshPeers(epoch)
                WifiP2pManager.WIFI_P2P_CONNECTION_CHANGED_ACTION -> refreshGroup(epoch)
                WifiP2pManager.WIFI_P2P_STATE_CHANGED_ACTION ->
                    if (intent.getIntExtra(WifiP2pManager.EXTRA_WIFI_STATE, 0) == WifiP2pManager.WIFI_P2P_STATE_DISABLED) {
                        terminate("disconnected", "Se desactivó Wi-Fi Direct.")
                    }
            }
        }
    }

    private val permissionAlias get() = if (Build.VERSION.SDK_INT >= 33) "nearby" else "legacyLocation"

    private fun requiredPermissions() = if (Build.VERSION.SDK_INT >= 37) {
        listOf(permissionAlias, "localNetwork")
    } else listOf(permissionAlias)

    private fun canConnect() = requiredPermissions().all { getPermissionState(it) == PermissionState.GRANTED }

    @PluginMethod fun status(call: PluginCall) = dispatch(call) { call.resolve(snapshot()) }

    @PluginMethod fun requestAccess(call: PluginCall) = dispatch(call) {
        val missing = requiredPermissions().filter { getPermissionState(it) != PermissionState.GRANTED }.toMutableList()
        if (Build.VERSION.SDK_INT < 33 && missing.isNotEmpty()) missing.add("legacyCoarse")
        if (missing.isEmpty()) call.resolve(snapshot())
        else requestPermissionForAliases(missing.toTypedArray(), call, "accessResult")
    }

    @PermissionCallback private fun accessResult(call: PluginCall) = dispatch(call) {
        call.resolve(snapshot())
    }

    @PluginMethod fun openSettings(call: PluginCall) = dispatch(call) {
        val intent = when (call.getString("section")) {
            "app" -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
            "location" -> Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)
            else -> Intent(Settings.ACTION_WIFI_SETTINGS)
        }
        activity.startActivity(intent)
        call.resolve()
    }

    @PluginMethod fun discover(call: PluginCall) = dispatch(call) {
        begin("sender", call) { current, token ->
            setPhase("searching", "Buscando equipos cercanos…")
            manager.discoverPeers(current, action(token) { refreshPeers(token) })
            after(token, 12_000) {
                if (phase == "searching") {
                    if (peers.isEmpty()) setPhase("empty", "No se encontraron receptores. Abre Connect en el otro equipo.")
                    else setPhase("found", "Selecciona el equipo receptor.")
                }
            }
        }
    }

    @PluginMethod fun prepare(call: PluginCall) = dispatch(call) {
        begin("receiver", call) { current, token ->
            ownsOperation = true
            setPhase("preparing", "Preparando un grupo Wi-Fi Direct…")
            manager.createGroup(current, action(token) { pollGroup(token) })
            after(token, 16_000) {
                if (phase == "preparing") terminate("timeout", "Android no logró preparar el grupo a tiempo.")
            }
            after(token, 125_000) {
                if (phase in setOf("ready", "consent")) terminate("timeout", "Venció la espera de conexión.")
            }
        }
    }

    @Suppress("DEPRECATION")
    @PluginMethod fun pair(call: PluginCall) = dispatch(call) {
        require(canConnect()) { "Permiso de conexión no concedido." }
        require(role == "sender" && phase in setOf("searching", "found"))
        val key = call.getString("peerId")
        val peer = peers.firstOrNull { it.deviceAddress == key } ?: error("Selecciona un equipo encontrado.")
        expectedPeer = peer.deviceAddress
        partner = peer.deviceName
        ownsOperation = true
        setPhase("connecting", "Acepta la invitación de Android en el equipo seleccionado.")
        val current = channel ?: error("Canal Wi-Fi Direct cerrado.")
        val config = WifiP2pConfig().apply {
            deviceAddress = peer.deviceAddress
            groupOwnerIntent = 0
            wps.setup = WpsInfo.PBC
        }
        val token = epoch
        manager.connect(current, config, action(token) { pollGroup(token) })
        after(token, 50_000) {
            if (phase == "connecting") terminate("timeout", "La invitación fue rechazada o venció.")
        }
        call.resolve()
    }

    @PluginMethod fun accept(call: PluginCall) = dispatch(call) {
        require(canConnect()) { "Permiso de conexión no concedido." }
        require(role == "receiver" && phase == "consent")
        val owner = ownerAddress ?: error("El enlace ya no está disponible.")
        val transport = DirectSession()
        session = transport
        setPhase("awaitingOffer", "Conexión aceptada. Esperando la ficha…")
        val token = epoch
        execute(token, transport) {
            transport.receive(owner) { ficha ->
                main.post {
                    if (epoch == token && session === transport) {
                        offer = ficha
                        setPhase("incoming", "Ficha verificada. Decide si deseas importarla.")
                    }
                }
            }
        }
        call.resolve()
    }

    @PluginMethod fun send(call: PluginCall) = dispatch(call) {
        require(canConnect()) { "Permiso de conexión no concedido." }
        require(role == "sender" && phase == "connected")
        val owner = ownerAddress ?: error("El enlace ya no está disponible.")
        val ficha = FichaWire.validate(Ficha(call.getString("id") ?: "", call.getString("name") ?: "",
            call.getInt("km") ?: -1))
        val transport = DirectSession()
        session = transport
        setPhase("sending", "Enviando ficha y esperando la decisión del receptor…")
        execute(epoch, transport) { transport.send(owner, ficha) }
        call.resolve()
    }

    @PluginMethod fun decide(call: PluginCall) = dispatch(call) {
        require(phase == "incoming" && role == "receiver")
        require(offer?.id == call.getString("id"))
        val outcome = call.getString("outcome") ?: error("Resultado inválido.")
        session?.finish(outcome) ?: error("La sesión terminó.")
        setPhase("resolving", "Enviando la confirmación…")
        call.resolve()
    }

    @PluginMethod fun cancel(call: PluginCall) = dispatch(call) {
        terminate("cancelled", "Sesión cerrada.")
        call.resolve()
    }

    private fun begin(nextRole: String, call: PluginCall, start: (WifiP2pManager.Channel, Int) -> Unit) {
        require(role == null) { "Cierra la sesión anterior." }
        require(supported()) { "Este equipo no admite Wi-Fi Direct." }
        require(wifiEnabled()) { "Activa Wi-Fi primero." }
        require(locationEnabled()) { "Activa la ubicación del sistema para el descubrimiento." }
        require(canConnect()) { "Concede los permisos de dispositivos cercanos y red local que solicita Android." }
        val current = channel ?: manager.initialize(context, Looper.getMainLooper()) {
            channel = null
            if (role != null) terminate("disconnected", "Se cerró el servicio Wi-Fi Direct.")
        }?.also { channel = it } ?: error("Wi-Fi Direct no pudo inicializarse.")
        installReceiver()
        role = nextRole
        peers = emptyList()
        device = ""
        partner = ""
        expectedPeer = ""
        ownsOperation = false
        val token = ++epoch
        setPhase(if (nextRole == "receiver") "preparing" else "searching", "Iniciando Wi-Fi Direct…")
        monitorPrerequisites(token)
        if (nextRole == "receiver" && Build.VERSION.SDK_INT >= 29) {
            manager.requestDeviceInfo(current) { local ->
                if (epoch == token && !local?.deviceName.isNullOrBlank()) {
                    device = local.deviceName
                    publish()
                }
            }
        }
        manager.requestGroupInfo(current) { group ->
            if (epoch != token) return@requestGroupInfo
            if (group != null) terminate("error", "Ya hay otro grupo Wi-Fi Direct activo. Ciérralo desde los ajustes.")
            else runCatching { start(current, token) }.onFailure { terminate("error", "Android impidió iniciar Wi-Fi Direct.") }
        }
        call.resolve()
    }

    private fun refreshPeers(token: Int) {
        if (role != "sender" || phase !in setOf("searching", "found")) return
        val current = channel ?: return
        runCatching {
            manager.requestPeers(current) { result ->
                if (epoch == token && phase in setOf("searching", "found")) {
                    peers = result.deviceList.filter { it.isGroupOwner && it.status != WifiP2pDevice.UNAVAILABLE }
                    publish()
                }
            }
        }.onFailure { terminate("error", "Android bloqueó el descubrimiento.") }
    }

    private fun pollGroup(token: Int) {
        if (epoch != token) return
        refreshGroup(token)
        after(token, 850) { pollGroup(token) }
    }

    private fun monitorPrerequisites(token: Int) {
        after(token, 1_000) {
            when {
                !canConnect() -> terminate("error", "Android retiró el permiso. Concédelo en Ajustes y vuelve a conectar.")
                !wifiEnabled() -> terminate("disconnected", "Se desactivó Wi-Fi. Actívalo y vuelve a conectar.")
                phase in setOf("searching", "found", "preparing") && !locationEnabled() ->
                    terminate("error", "Activa la ubicación del sistema y vuelve a buscar.")
                else -> monitorPrerequisites(token)
            }
        }
    }

    private fun refreshGroup(token: Int) {
        if (!ownsOperation) return
        val current = channel ?: return
        runCatching {
            manager.requestConnectionInfo(current) { info ->
                if (epoch != token) return@requestConnectionInfo
                if (!info.groupFormed || info.groupOwnerAddress == null) {
                    if (ownerAddress != null) terminate("disconnected", "Se perdió el enlace Wi-Fi Direct.")
                    return@requestConnectionInfo
                }
                ownerAddress = info.groupOwnerAddress
                withNetworkAccess { manager.requestGroupInfo(current) { group ->
                    if (epoch != token || group == null) return@requestGroupInfo
                    if (role == "receiver" && info.isGroupOwner) {
                        group.owner.deviceName?.takeIf { it.isNotBlank() }?.let { device = it }
                        if (phase == "preparing") setPhase("ready", "Equipo listo. Acepta la invitación de Android cuando aparezca.")
                        val clients = group.clientList.toList()
                        if (clients.size > 1) {
                            terminate("error", "Se detectó más de un equipo en el grupo.")
                        } else if (clients.isEmpty() && phase in setOf("consent", "awaitingOffer", "incoming")) {
                            terminate("disconnected", "El emisor salió del grupo.")
                        } else if (clients.size == 1 && phase == "ready") {
                            partner = clients.first().deviceName.orEmpty()
                            setPhase("consent", "Revisa el equipo antes de aceptar la recepción.")
                        }
                    } else if (role == "sender" && !info.isGroupOwner && phase == "connecting") {
                        if (!group.owner.deviceAddress.equals(expectedPeer, ignoreCase = true)) {
                            terminate("error", "El grupo no pertenece al equipo que seleccionaste.")
                            return@requestGroupInfo
                        }
                        setPhase("connected", "Enlace directo establecido. Pide al receptor que pulse Aceptar conexión antes de enviar.")
                        after(token, 65_000) {
                            if (phase == "connected") terminate("timeout", "Venció la espera para confirmar el envío.")
                        }
                    }
                } }
            }
        }.onFailure { terminate("error", "Android bloqueó la consulta del grupo.") }
    }

    private fun withNetworkAccess(work: () -> Unit) {
        if (!canConnect()) {
            terminate("error", "El permiso de red local ya no está disponible.")
            return
        }
        try { work() } catch (_: SecurityException) {
            terminate("error", "Android retiró el acceso a la conexión.")
        }
    }

    private fun execute(token: Int, active: DirectSession, exchange: () -> String) {
        executor.execute {
            val result = runCatching(exchange)
            main.post {
                if (epoch == token && session === active) {
                    result.onSuccess { outcome ->
                        val text = when (outcome) {
                            "imported" -> "Ficha importada en el dispositivo receptor."
                            "duplicate" -> "El receptor ya tiene esta ficha."
                            else -> "El receptor rechazó la importación."
                        }
                        setPhase(outcome, text)
                        after(token, 450) { terminate(outcome, text) }
                    }.onFailure {
                        when (it) {
                            is InvalidFicha -> terminate("error", "La ficha no es válida. No se importó ningún dato.")
                            is ReceiptMissing -> terminate("unconfirmed", "No llegó la confirmación. Puedes reconectar y reenviar la misma ficha sin duplicarla.")
                            is ReceiptNotSent -> terminate(it.outcome, if (it.outcome == "imported")
                                "La ficha quedó guardada. No se pudo enviar la confirmación."
                                else "No se pudo comunicar la decisión al emisor.")
                            is SocketTimeoutException -> terminate("timeout", "Se agotó el tiempo de la transferencia. Prepara otra recepción.")
                            else -> terminate("error", "Se interrumpió la transferencia. Comprueba Wi-Fi y vuelve a conectar.")
                        }
                    }
                }
            }
        }
    }

    private fun installReceiver() {
        if (receiverRegistered) return
        val filter = IntentFilter().apply {
            addAction(WifiP2pManager.WIFI_P2P_STATE_CHANGED_ACTION)
            addAction(WifiP2pManager.WIFI_P2P_PEERS_CHANGED_ACTION)
            addAction(WifiP2pManager.WIFI_P2P_CONNECTION_CHANGED_ACTION)
        }
        ContextCompat.registerReceiver(context, updates, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
        receiverRegistered = true
    }

    private fun action(token: Int, success: () -> Unit) = object : WifiP2pManager.ActionListener {
        override fun onSuccess() { if (epoch == token) success() }
        override fun onFailure(reason: Int) {
            if (epoch == token) terminate("error", "Wi-Fi Direct no pudo completar la operación (código $reason).")
        }
    }

    private fun terminate(next: String, text: String) {
        val closing = channel
        val disconnect = ownsOperation
        val cancelAttempt = role == "sender" && phase == "connecting"
        val receiptLost = role == "sender" && phase == "sending" && next == "disconnected"
        ++epoch
        session?.close()
        session = null
        offer = null
        peerReset()
        if (closing != null) {
            runCatching { manager.stopPeerDiscovery(closing, null) }
            if (cancelAttempt) runCatching { manager.cancelConnect(closing, null) }
            if (disconnect) runCatching { manager.removeGroup(closing, null) }
        }
        if (receiptLost) setPhase("unconfirmed", "Se perdió el enlace antes de recibir la confirmación. Reconecta y reenvía la misma ficha.")
        else setPhase(next, text)
    }

    private fun peerReset() {
        ownsOperation = false
        role = null
        ownerAddress = null
        peers = emptyList()
    }

    private fun supported() = context.packageManager.hasSystemFeature(PackageManager.FEATURE_WIFI_DIRECT) && manager != null
    private fun wifiEnabled() = context.getSystemService(WifiManager::class.java)?.isWifiEnabled == true
    private fun locationEnabled() = if (Build.VERSION.SDK_INT >= 28) {
        context.getSystemService(LocationManager::class.java)?.isLocationEnabled == true
    } else Settings.Secure.getInt(context.contentResolver, Settings.Secure.LOCATION_MODE, 0) != 0

    private fun snapshot(): JSObject {
        val items = JSArray()
        peers.forEach { peer ->
            items.put(JSObject().put("id", peer.deviceAddress)
                .put("name", peer.deviceName.ifBlank { "Equipo cercano" }))
        }
        return JSObject().put("phase", phase).put("message", message).put("peers", items)
            .put("supported", supported()).put("wifi", wifiEnabled()).put("location", locationEnabled())
            .put("permission", canConnect())
            .put("active", role != null).put("device", device).put("partner", partner)
            .put("offer", offer?.let { JSObject().put("id", it.id).put("name", it.name).put("km", it.km) })
    }

    private fun publish() = notifyListeners("state", snapshot())
    private fun setPhase(next: String, text: String) { phase = next; message = text; publish() }
    private fun after(token: Int, ms: Long, run: () -> Unit) =
        main.postDelayed({ if (epoch == token) run() }, ms)
    private fun dispatch(call: PluginCall, work: () -> Unit) {
        main.post { runCatching(work).onFailure { call.reject(it.message ?: "Error de Wi-Fi Direct.") } }
    }

    private val closeInBackground = Runnable {
        if (role != null) terminate("cancelled", "La sesión se cerró al salir de la aplicación.")
    }

    override fun handleOnResume() {
        main.removeCallbacks(closeInBackground)
        publish()
    }
    override fun handleOnStop() { main.postDelayed(closeInBackground, 65_000) }
    override fun handleOnDestroy() {
        main.removeCallbacks(closeInBackground)
        if (role != null) terminate("cancelled", "Sesión cerrada.")
        if (receiverRegistered) context.unregisterReceiver(updates)
        if (Build.VERSION.SDK_INT >= 27) channel?.close()
        executor.shutdownNow()
    }
}
