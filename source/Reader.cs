using System;
using System.Threading.Tasks;

public static class LabelReader {
    internal static Task<T> AsTask<T>(Windows.Foundation.IAsyncOperation<T> op) {
        var t = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        op.Completed = (a,status) => {
            try { t.TrySetResult(a.GetResults()); }
            catch(Exception error){ t.TrySetException(error); }
        };
        return t.Task;
    }
}
