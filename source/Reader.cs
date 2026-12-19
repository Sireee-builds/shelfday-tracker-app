using System;
using System.IO;
using System.Threading.Tasks;
using Windows.Media.Ocr;
using Windows.Graphics.Imaging;
using Windows.Storage.Streams;

public static class LabelReader {
    internal static Task<T> AsTask<T>(Windows.Foundation.IAsyncOperation<T> op) {
        var t = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        op.Completed = (a,status) => {
            try { t.TrySetResult(a.GetResults()); }
            catch(Exception error){ t.TrySetException(error); }
        };
        return t.Task;
    }
    public static async Task<string> Read(byte[] data) {
        var engine = OcrEngine.TryCreateFromUserProfileLanguages();
        if (engine == null) throw new Exception("Install a Windows OCR language to scan a date, or enter it by hand.");
        using(var stream = new InMemoryRandomAccessStream()){
            using (var writer = new DataWriter(stream)){
                writer.WriteBytes(data);
                await AsTask<uint>(writer.StoreAsync());
                writer.DetachStream();
            }
            stream.Seek(0);
            var decoder = await AsTask(BitmapDecoder.CreateAsync(stream));
            using(var bitmap = await AsTask(decoder.GetSoftwareBitmapAsync(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied))){
                var result = await AsTask(engine.RecognizeAsync(bitmap));
                var lines = new System.Collections.Generic.List<string>();
                foreach(var line in result.Lines) lines.Add(line.Text);
                return String.Join("\n",lines);
            }
        }
    }
}


