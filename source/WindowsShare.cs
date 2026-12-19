using System;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Threading.Tasks;
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage;

// Desktop HWND interop for Windows' own share picker.
sealed class WindowsShare : IDisposable {
    [ComImport, Guid("3A3DCD6C-3EAB-43DC-BCDE-45671CE800C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShareInterop {
        IntPtr GetForWindow([In] IntPtr hwnd,[In] ref Guid iid);
        void ShowShareUIForWindow(IntPtr hwnd);
    }
    DataTransferManager manager;
    StorageFile prepared;
    readonly IntPtr hwnd;
    readonly IShareInterop factory;
    public WindowsShare(IntPtr window) {
        hwnd=window;
        factory=(IShareInterop)WindowsRuntimeMarshal.GetActivationFactory(typeof(DataTransferManager));
        Guid iid=new Guid("A5CAEE9B-8708-49D1-8D36-67D25A8DA00C");
        var ptr=factory.GetForWindow(hwnd,ref iid);
        try{manager=(DataTransferManager)Marshal.GetObjectForIUnknown(ptr);}
        finally{Marshal.Release(ptr);}
        manager.DataRequested+=Requested;
    }
    public async Task Prepare(string path) {
        prepared=await LabelReader.AsTask(StorageFile.GetFileFromPathAsync(path));
    }
    public void Show(){factory.ShowShareUIForWindow(hwnd);}
    void Requested(DataTransferManager sender,DataRequestedEventArgs e) {
        if(prepared==null){e.Request.FailWithDisplayText("Select a Shelfday file first.");return;}
        e.Request.Data.Properties.Title=prepared.Name;
        e.Request.Data.SetStorageItems(new IStorageItem[]{prepared},true);
    }
    public void Dispose(){if(manager!=null)manager.DataRequested-=Requested;}
}
