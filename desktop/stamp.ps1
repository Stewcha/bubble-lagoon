# Gives the exe our own icon, name and version instead of Electron's
param([string]$Exe, [string]$Ico, [string]$Version)
Add-Type -TypeDefinition @'
using System; using System.IO; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class Stamp {
  [DllImport("kernel32", CharSet=CharSet.Unicode, SetLastError=true)] static extern IntPtr BeginUpdateResource(string f, bool del);
  [DllImport("kernel32", CharSet=CharSet.Unicode, SetLastError=true)] static extern bool UpdateResource(IntPtr h, IntPtr type, IntPtr name, ushort lang, byte[] data, int size);
  [DllImport("kernel32", SetLastError=true)] static extern bool EndUpdateResource(IntPtr h, bool discard);
  static byte[] Block(string key, ushort type, byte[] val, int valLen, params byte[][] kids) {
    var m = new MemoryStream(); var w = new BinaryWriter(m);
    w.Write((ushort)0); w.Write((ushort)valLen); w.Write(type); w.Write(Encoding.Unicode.GetBytes(key + "\0")); Pad(w);
    if (val != null) w.Write(val);
    foreach (var k in kids) { Pad(w); w.Write(k); }
    w.Flush(); var b = m.ToArray(); b[0] = (byte)b.Length; b[1] = (byte)(b.Length >> 8); return b;
  }
  static void Pad(BinaryWriter w) { w.Flush(); while (w.BaseStream.Length % 4 != 0) w.Write((byte)0); }
  static byte[] Str(string k, string v) { return Block(k, 1, Encoding.Unicode.GetBytes(v + "\0"), v.Length + 1); }
  static void Put(IntPtr h, int type, int id, byte[] d) { if (!UpdateResource(h, (IntPtr)type, (IntPtr)id, 1033, d, d.Length)) throw new Exception("resource " + type + "/" + id + " error " + Marshal.GetLastWin32Error()); }
  public static void Run(string exe, string ico, string ver) {
    var b = File.ReadAllBytes(ico); int n = BitConverter.ToUInt16(b, 4);
    var h = BeginUpdateResource(exe, false); if (h == IntPtr.Zero) throw new Exception("cannot open the exe");
    var g = new MemoryStream(); g.Write(b, 0, 6);
    for (int i = 0; i < n; i++) { int o = 6 + i * 16, size = BitConverter.ToInt32(b, o + 8), at = BitConverter.ToInt32(b, o + 12); var d = new byte[size]; Array.Copy(b, at, d, 0, size); Put(h, 3, i + 1, d); g.Write(b, o, 12); g.Write(BitConverter.GetBytes((ushort)(i + 1)), 0, 2); }
    Put(h, 14, 1, g.ToArray());
    var p = (ver + ".0.0.0").Split('.'); var f = new MemoryStream(); var w = new BinaryWriter(f);
    uint hi = (uint)(int.Parse(p[0]) << 16 | int.Parse(p[1])), lo = (uint)(int.Parse(p[2]) << 16);
    foreach (uint x in new uint[] {0xFEEF04BD, 0x10000, hi, lo, hi, lo, 0x3F, 0, 0x40004, 1, 0, 0, 0}) w.Write(x);
    var s = Block("StringFileInfo", 1, null, 0, Block("040904b0", 1, null, 0, Str("CompanyName", "Stewcha"), Str("FileDescription", "Bubble Lagoon"), Str("FileVersion", ver), Str("InternalName", "Bubble Lagoon"), Str("OriginalFilename", "Bubble Lagoon.exe"), Str("ProductName", "Bubble Lagoon"), Str("ProductVersion", ver)));
    var t = Block("VarFileInfo", 1, null, 0, Block("Translation", 0, new byte[] {9, 4, 0xB0, 4}, 4));
    Put(h, 16, 1, Block("VS_VERSION_INFO", 0, f.ToArray(), 52, s, t));
    if (!EndUpdateResource(h, false)) throw new Exception("cannot write the exe, error " + Marshal.GetLastWin32Error());
  }
}
'@
[Stamp]::Run($Exe, $Ico, $Version)
