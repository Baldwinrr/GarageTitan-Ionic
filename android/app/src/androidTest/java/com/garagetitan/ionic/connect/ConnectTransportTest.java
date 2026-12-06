package com.garagetitan.ionic.connect;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import android.util.Base64;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public final class ConnectTransportTest {
    private static final InetAddress LOCAL = InetAddress.getLoopbackAddress();
    private static final String ID = "11111111-1111-4111-8111-111111111111";

    private interface WriteFrame {
        void write(DataOutputStream out) throws Exception;
    }

    @Test public void rejectsInvalidFramesOverTheNativeReceiver() throws Exception {
        expectRejected(out -> out.writeInt(0), InvalidFicha.class);
        expectRejected(out -> out.writeInt(-1), InvalidFicha.class);
        expectRejected(out -> out.writeInt(FichaWire.MAX_FRAME + 1), InvalidFicha.class);
        expectRejected(out -> writeFrame(out, "{'version':1}"), InvalidFicha.class);
        expectRejected(out -> writeFrame(out, offer("no-es-un-uuid", 42600)), InvalidFicha.class);
        expectRejected(out -> writeFrame(out, offer(ID, -1)), InvalidFicha.class);
        expectRejected(out -> writeFrame(out, offer(ID, 10_000_000)), InvalidFicha.class);
    }

    @Test public void handlesAConnectionClosingMidFrame() throws Exception {
        expectRejected(out -> {
            out.writeInt(40);
            out.writeByte('{');
        }, EOFException.class);
    }

    @Test public void peerMayReceiveTheOfferWhileTheSenderLosesTheReceipt() throws Exception {
        ExecutorService executor = Executors.newSingleThreadExecutor();
        try (DirectSession sender = new DirectSession(); ServerSocket peer = new ServerSocket()) {
            peer.setReuseAddress(true);
            peer.bind(new InetSocketAddress(LOCAL, FichaWire.PORT));
            var received = executor.submit(() -> {
                try (Socket socket = peer.accept()) {
                    return FichaWire.INSTANCE.readOffer(new DataInputStream(socket.getInputStream()));
                }
            });
            Ficha ficha = new Ficha(ID, "Mazda CX-5 2020", 42600);
            assertThrows(ReceiptMissing.class, () -> sender.send(LOCAL, ficha));
            assertEquals(ficha, received.get(3, TimeUnit.SECONDS));
        } finally {
            executor.shutdownNow();
        }
    }

    private static void expectRejected(WriteFrame frame, Class<?> cause) throws Exception {
        ExecutorService executor = Executors.newSingleThreadExecutor();
        AtomicBoolean published = new AtomicBoolean();
        try (DirectSession session = new DirectSession()) {
            var receiver = executor.submit(() -> session.receive(LOCAL, offer -> {
                published.set(true);
                return kotlin.Unit.INSTANCE;
            }));
            try (Socket peer = connect()) {
                var out = new DataOutputStream(peer.getOutputStream());
                frame.write(out);
                out.flush();
            }
            var failure = assertThrows(ExecutionException.class, () -> receiver.get(4, TimeUnit.SECONDS));
            assertNotNull(failure.getCause());
            assertTrue(failure.getCause().toString(), cause.isInstance(failure.getCause()));
            assertFalse("Invalid or incomplete frames must not reach the preview", published.get());
        } finally {
            executor.shutdownNow();
        }
    }

    private static Socket connect() throws Exception {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(4);
        while (true) {
            Socket socket = new Socket();
            try {
                socket.connect(new InetSocketAddress(LOCAL, FichaWire.PORT), 500);
                return socket;
            } catch (IOException failure) {
                socket.close();
                if (System.nanoTime() >= deadline) throw failure;
                Thread.sleep(50);
            }
        }
    }

    private static void writeFrame(DataOutputStream out, String data) throws IOException {
        byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
        out.writeInt(bytes.length);
        out.write(bytes);
    }

    private static String offer(String id, int km) throws Exception {
        byte[] body = new JSONObject().put("name", "Mazda CX-5 2020").put("km", km)
            .toString().getBytes(StandardCharsets.UTF_8);
        StringBuilder digest = new StringBuilder();
        for (byte value : MessageDigest.getInstance("SHA-256").digest(body)) {
            digest.append(String.format(Locale.ROOT, "%02x", value & 0xff));
        }
        return new JSONObject().put("version", 1).put("type", "offer").put("id", id)
            .put("payload", Base64.encodeToString(body, Base64.NO_WRAP))
            .put("sha256", digest.toString())
            .toString();
    }
}
