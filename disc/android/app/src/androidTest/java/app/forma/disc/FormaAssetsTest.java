package app.forma.disc;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import android.content.Context;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class FormaAssetsTest {
    @Test
    public void shipsOfflineJournal() throws Exception {
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("app.forma.disc", app.getPackageName());
        for (String asset : new String[]{"index.html", "atlas.js", "assets/plate.png", "assets/video/squat.mp4"}) {
            try (java.io.InputStream input = app.getAssets().open("public/" + asset)) {
                assertTrue(input.read() >= 0);
            }
        }
    }
}
