package com.garagetitan.ionic.connect

import java.io.Closeable
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.SocketTimeoutException
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

internal class ReceiptMissing(cause: Exception) : IOException("El emisor no recibió confirmación", cause)
internal class ReceiptNotSent(val outcome: String, cause: IOException) : IOException("No se pudo enviar el resultado", cause)

/** One approved TCP exchange. Closing the session interrupts the listener and client. */
internal class DirectSession : Closeable {
    private val decisionReady = CountDownLatch(1)
    @Volatile private var decision: String? = null
    @Volatile private var closed = false
    private var socket: Socket? = null
    private var serverSocket: ServerSocket? = null

    fun send(owner: InetAddress, ficha: Ficha): String {
        val destination = InetSocketAddress(owner, FichaWire.PORT)
        val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(9)
        while (!closed) {
            val client = attach(Socket())
            try {
                client.connect(destination, 1500)
            } catch (failure: IOException) {
                client.close()
                if (closed) throw failure
                if (System.nanoTime() >= deadline) throw SocketTimeoutException("El receptor no abrió la recepción")
                Thread.sleep(350)
                continue
            }
            return client.use {
                it.soTimeout = 70_000
                try {
                    FichaWire.writeOffer(DataOutputStream(it.getOutputStream()), ficha)
                    FichaWire.readResult(DataInputStream(it.getInputStream()), ficha.id)
                } catch (failure: Exception) {
                    // Once connected, an incomplete response cannot tell us whether the copy was saved.
                    throw ReceiptMissing(failure)
                }
            }
        }
        throw IOException("Sesión cerrada")
    }

    fun receive(bindAddress: InetAddress, onOffer: (Ficha) -> Unit): String {
        val listener = attach(ServerSocket())
        return listener.use {
            it.reuseAddress = true
            it.bind(InetSocketAddress(bindAddress, FichaWire.PORT), 1)
            it.soTimeout = 35_000
            attach(it.accept()).use { client ->
                client.soTimeout = 7_000
                val ficha = FichaWire.readOffer(DataInputStream(client.getInputStream()))
                onOffer(ficha)
                if (!decisionReady.await(55, TimeUnit.SECONDS)) {
                    FichaWire.writeResult(DataOutputStream(client.getOutputStream()), ficha.id, "rejected")
                    throw SocketTimeoutException("Venció la revisión de la ficha")
                }
                val outcome = decision ?: throw IOException("Sesión cerrada")
                try {
                    FichaWire.writeResult(DataOutputStream(client.getOutputStream()), ficha.id, outcome)
                } catch (failure: IOException) {
                    throw ReceiptNotSent(outcome, failure)
                }
                outcome
            }
        }
    }

    @Synchronized fun finish(outcome: String) {
        check(!closed && decision == null && outcome in FichaWire.outcomes)
        decision = outcome
        decisionReady.countDown()
    }

    @Synchronized private fun attach(client: Socket): Socket {
        if (closed) {
            client.close()
            throw IOException("Sesión cerrada")
        }
        socket = client
        return client
    }

    @Synchronized private fun attach(listener: ServerSocket): ServerSocket {
        if (closed) {
            listener.close()
            throw IOException("Sesión cerrada")
        }
        serverSocket = listener
        return listener
    }

    @Synchronized override fun close() {
        closed = true
        decisionReady.countDown()
        runCatching { socket?.close() }
        runCatching { serverSocket?.close() }
    }
}
