import android.os.SystemClock;
import android.view.InputDevice;
import android.view.InputEvent;
import android.view.MotionEvent;
import java.lang.reflect.Method;

/** Test-only input through Android's touchscreen dispatcher in the disposable emulator. */
public final class PinchInput {
    public static void main(String[] args) throws Exception {
        float x = Float.parseFloat(args[0]);
        float y = Float.parseFloat(args[1]);
        float from = Float.parseFloat(args[2]);
        float to = Float.parseFloat(args[3]);
        Class<?> input = Class.forName("android.hardware.input.InputManagerGlobal");
        Object manager = input.getMethod("getInstance").invoke(null);
        Method inject = input.getMethod("injectInputEvent", InputEvent.class, int.class);

        MotionEvent.PointerProperties[] properties = new MotionEvent.PointerProperties[2];
        MotionEvent.PointerCoords[] points = new MotionEvent.PointerCoords[2];
        for (int index = 0; index < 2; index++) {
            properties[index] = new MotionEvent.PointerProperties();
            properties[index].id = index;
            properties[index].toolType = MotionEvent.TOOL_TYPE_FINGER;
            points[index] = new MotionEvent.PointerCoords();
            points[index].y = y;
            points[index].pressure = 1;
            points[index].size = 0.1f;
        }
        long start = SystemClock.uptimeMillis();
        points[0].x = x - from;
        points[1].x = x + from;
        send(manager, inject, start, MotionEvent.ACTION_DOWN, 1, properties, points);
        send(manager, inject, start, MotionEvent.ACTION_POINTER_DOWN | (1 << MotionEvent.ACTION_POINTER_INDEX_SHIFT),
             2, properties, points);
        for (int step = 1; step <= 12; step++) {
            SystemClock.sleep(25);
            float distance = from + (to - from) * step / 12f;
            points[0].x = x - distance;
            points[1].x = x + distance;
            send(manager, inject, start, MotionEvent.ACTION_MOVE, 2, properties, points);
        }
        send(manager, inject, start, MotionEvent.ACTION_POINTER_UP | (1 << MotionEvent.ACTION_POINTER_INDEX_SHIFT),
             2, properties, points);
        send(manager, inject, start, MotionEvent.ACTION_UP, 1, properties, points);
    }

    private static void send(Object manager, Method inject, long start, int action, int count,
                             MotionEvent.PointerProperties[] properties, MotionEvent.PointerCoords[] points)
            throws Exception {
        MotionEvent event = MotionEvent.obtain(start, SystemClock.uptimeMillis(), action, count,
                properties, points, 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0);
        try {
            if (!Boolean.TRUE.equals(inject.invoke(manager, event, 2))) {
                throw new IllegalStateException("Android rechazó el evento táctil " + action);
            }
        } finally {
            event.recycle();
        }
    }
}
