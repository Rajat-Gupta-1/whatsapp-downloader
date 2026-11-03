// IFileOpenDialog is the Explorer-style Windows picker. Keep its COM vtable in
// native order; paths and group names must never be interpolated into this code.
export const folderDialogSource = String.raw`
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class ClientFolderDialog {
  [ComImport, Guid("DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7")]
  private class FileOpenDialog { }
  [ComImport, Guid("42F85136-DB7E-439C-85F1-E4075D135FC8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IFileDialog {
    [PreserveSig] int Show(IntPtr owner);
    void SetFileTypes(uint count, IntPtr types);
    void SetFileTypeIndex(uint index);
    void GetFileTypeIndex(out uint index);
    void Advise(IntPtr events, out uint cookie);
    void Unadvise(uint cookie);
    void SetOptions(uint options);
    void GetOptions(out uint options);
    void SetDefaultFolder(IShellItem folder);
    void SetFolder(IShellItem folder);
    void GetFolder(out IShellItem folder);
    void GetCurrentSelection(out IShellItem item);
    void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string name);
    void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string name);
    void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string title);
    void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string text);
    void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string text);
    void GetResult(out IShellItem item);
    void AddPlace(IShellItem item, uint alignment);
    void SetDefaultExtension([MarshalAs(UnmanagedType.LPWStr)] string extension);
    void Close(int result);
    void SetClientGuid(ref Guid guid);
    void ClearClientData();
    void SetFilter(IntPtr filter);
  }
  [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  private interface IShellItem {
    void BindToHandler(IntPtr context, ref Guid handler, ref Guid iid, out IntPtr result);
    void GetParent(out IShellItem parent);
    void GetDisplayName(uint kind, out IntPtr name);
    void GetAttributes(uint mask, out uint attributes);
    void Compare(IShellItem other, uint hint, out int order);
  }
  [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();

  private static void Configure(IFileDialog dialog) {
    dialog.SetOptions(0x20 | 0x40 | 0x800 | 0x200000);
    dialog.SetTitle("Choose the folder reserved for this WhatsApp group");
    dialog.SetOkButtonLabel("Select folder");
  }
  [STAThread]
  public static int Main(string[] args) {
    Console.OutputEncoding = new UTF8Encoding(false);
    IFileDialog dialog = null;
    try {
      // Capture the window where Browse was clicked. No invisible topmost owner,
      // focus-stealing timer, or Windows Forms message pump is needed.
      IntPtr owner = GetForegroundWindow();
      dialog = (IFileDialog)new FileOpenDialog();
      Configure(dialog);
      if (args.Length == 1 && args[0] == "--verify") {
        uint options; dialog.GetOptions(out options);
        if ((options & 0x860) != 0x860) throw new Exception("Folder options were not applied.");
        Console.Write("ready"); return 0;
      }
      int result = dialog.Show(owner);
      if (result == unchecked((int)0x800704C7)) return 0;
      if (result != 0) Marshal.ThrowExceptionForHR(result);
      IShellItem item; dialog.GetResult(out item);
      try {
        IntPtr name; item.GetDisplayName(0x80058000, out name);
        try { Console.Write(Marshal.PtrToStringUni(name)); }
        finally { Marshal.FreeCoTaskMem(name); }
      } finally { Marshal.ReleaseComObject(item); }
      return 0;
    } catch (Exception error) { Console.Error.Write(error.Message); return 1; }
    finally { if (dialog != null) Marshal.ReleaseComObject(dialog); }
  }
}`;
