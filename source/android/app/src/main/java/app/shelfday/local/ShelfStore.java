package app.shelfday.local;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.AtomicFile;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "ShelfStore")
public class ShelfStore extends Plugin {
    private File file() {
        return new File(getContext().getNoBackupFilesDir(), "products.json");
    }
    private JSObject reply(String result) {
        JSObject object = new JSObject();
        object.put("result", result);
        return object;
    }
    @PluginMethod
    public synchronized void read(PluginCall call) {
        try {
            File path = file();
            boolean exists = path.exists() || new File(path.getPath() + ".bak").exists();
            String data = exists ? new String(new AtomicFile(path).readFully(), StandardCharsets.UTF_8) : "";
            call.resolve(reply(data));
        } catch (Exception e) {
            call.reject("Could not read products.", e);
        }
    }
    @PluginMethod
    public synchronized void save(PluginCall call) {
        AtomicFile out = new AtomicFile(file());
        FileOutputStream stream = null;
        try {
            String value = call.getString("value");
            if (value == null || value.length() > 8000000) throw new IllegalArgumentException();
            stream = out.startWrite();
            stream.write(value.getBytes(StandardCharsets.UTF_8));
            out.finishWrite(stream);
            ShelfWidget.refresh(getContext());
            call.resolve(reply(""));
        } catch (Exception e) {
            if (stream != null) out.failWrite(stream);
            call.reject("Could not save your changes.", e);
        }
    }
    @PluginMethod
    public synchronized void prepareShare(PluginCall call) {
        try {
            String data = call.getString("data");
            String name = call.getString("name");
            if (data == null || name == null || !name.matches("Shelfday-(report-[0-9-]+[.]pdf|backup-[0-9-]+[.]json)"))
                throw new IllegalArgumentException();
            File target = new File(getContext().getCacheDir(), name);
            byte[] contents = name.endsWith(".pdf") ? Base64.decode(data, Base64.DEFAULT) : data.getBytes(StandardCharsets.UTF_8);
            try (FileOutputStream stream = new FileOutputStream(target)) {
                stream.write(contents);
            }
            call.resolve(reply(android.net.Uri.fromFile(target).toString()));
        } catch (Exception e) {
            call.reject("Could not prepare the file.", e);
        }
    }
    @PluginMethod
    public void ocr(PluginCall call) {
        try {
            byte[] bytes = Base64.decode(call.getString("value"), Base64.DEFAULT);
            Bitmap image = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (image == null) throw new IllegalArgumentException();
            TextRecognizer reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
            reader.process(InputImage.fromBitmap(image, 0))
                .addOnSuccessListener(result -> call.resolve(reply(result.getText())))
                .addOnFailureListener(error -> call.reject("Could not read label.", error))
                .addOnCompleteListener(task -> { reader.close(); image.recycle(); });
        } catch (Exception e) {
            call.reject("Image could not be opened.", e);
        }
    }
}

