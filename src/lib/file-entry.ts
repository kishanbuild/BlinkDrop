export async function readDroppedEntry(entry: FileSystemEntry, prefix = ""): Promise<{ file: File; path: string }[]> {
  if (entry.isFile) return new Promise((resolve,reject) => (entry as FileSystemFileEntry).file((file) => resolve([{ file, path: `${prefix}${file.name}` }]), reject));
  if (!entry.isDirectory) return [];
  const reader=(entry as FileSystemDirectoryEntry).createReader(); const entries:FileSystemEntry[]=[]; let batch:FileSystemEntry[]=[];
  do { batch=await new Promise<FileSystemEntry[]>((resolve,reject)=>reader.readEntries(resolve,reject)); entries.push(...batch); } while(batch.length);
  const nested=await Promise.all(entries.map((child)=>readDroppedEntry(child,`${prefix}${entry.name}/`)));
  return nested.flat();
}
