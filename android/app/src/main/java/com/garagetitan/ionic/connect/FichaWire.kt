package com.garagetitan.ionic.connect

import android.util.Base64
import org.json.JSONObject
import org.json.JSONTokener
import java.io.DataInputStream
import java.io.DataOutputStream
import java.nio.ByteBuffer
import java.security.MessageDigest

internal data class Ficha(val id: String, val name: String, val km: Int)

internal object FichaWire {
    const val PORT = 38741
    const val MAX_FRAME = 4096
    private const val MAX_BODY = 512
    private const val VERSION = 1
    private val identifier = Regex("[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")
    private val digestHex = Regex("[0-9a-f]{64}")
    val outcomes = setOf("imported", "rejected", "duplicate")

    fun validate(ficha: Ficha): Ficha {
        require(identifier.matches(ficha.id))
        require(ficha.name.isNotBlank() && ficha.name == ficha.name.trim() && ficha.name.length <= 64)
        require(ficha.name.none { it.isISOControl() })
        require(ficha.km in 0..9_999_999)
        return ficha
    }

    fun writeOffer(out: DataOutputStream, ficha: Ficha) {
        validate(ficha)
        val body = JSONObject().put("name", ficha.name).put("km", ficha.km)
            .toString().toByteArray(Charsets.UTF_8)
        write(out, header("offer", ficha.id)
            .put("payload", Base64.encodeToString(body, Base64.NO_WRAP))
            .put("sha256", hash(body)))
    }

    fun readOffer(input: DataInputStream): Ficha {
        val envelope = read(input)
        val id = checkHeader(envelope, "offer", setOf("payload", "sha256"))
        val encoded = envelope.get("payload") as? String ?: error("Carga inválida")
        val digest = envelope.get("sha256") as? String ?: error("Resumen inválido")
        require(encoded.length <= (MAX_BODY + 2) / 3 * 4 && digestHex.matches(digest))
        val body = Base64.decode(encoded, Base64.NO_WRAP)
        require(body.size in 1..MAX_BODY && Base64.encodeToString(body, Base64.NO_WRAP) == encoded)
        require(MessageDigest.isEqual(hash(body).toByteArray(), digest.toByteArray()))
        val vehicle = parse(body)
        require(vehicle.keys().asSequence().toSet() == setOf("name", "km"))
        return validate(Ficha(id, vehicle.get("name") as String, vehicle.get("km") as Int))
    }

    fun writeResult(out: DataOutputStream, id: String, outcome: String) {
        require(identifier.matches(id) && outcome in outcomes)
        write(out, header("result", id).put("outcome", outcome))
    }

    fun readResult(input: DataInputStream, expectedId: String): String {
        val reply = read(input)
        require(checkHeader(reply, "result", setOf("outcome")) == expectedId)
        val status = reply.get("outcome") as String
        require(status in outcomes)
        return status
    }

    private fun header(type: String, id: String) =
        JSONObject().put("version", VERSION).put("type", type).put("id", id)

    private fun checkHeader(message: JSONObject, type: String, extra: Set<String>): String {
        require(message.keys().asSequence().toSet() == extra + setOf("version", "type", "id"))
        require(message.get("version") == VERSION && message.get("type") == type)
        return (message.get("id") as String).also { require(identifier.matches(it)) }
    }

    private fun hash(bytes: ByteArray): String = MessageDigest.getInstance("SHA-256")
        .digest(bytes).joinToString("") { "%02x".format(it.toInt() and 255) }

    private fun write(out: DataOutputStream, message: JSONObject) {
        val bytes = message.toString().toByteArray(Charsets.UTF_8)
        require(bytes.size in 1..MAX_FRAME)
        out.writeInt(bytes.size)
        out.write(bytes)
        out.flush()
    }

    private fun read(input: DataInputStream): JSONObject {
        val size = input.readInt()
        require(size in 1..MAX_FRAME) { "Tamaño de paquete inválido" }
        return parse(ByteArray(size).also(input::readFully))
    }

    private fun parse(bytes: ByteArray): JSONObject {
        val text = Charsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString()
        val tokenizer = JSONTokener(text)
        val value = tokenizer.nextValue() as JSONObject
        require(tokenizer.nextClean() == '\u0000')
        return value
    }
}
