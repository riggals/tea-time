import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";

export async function exportJsonBackup(fileName, jsonString) {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  file.write(jsonString);
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      dialogTitle: "Export TEA Time backup",
    });
    return { ok: true, method: "share" };
  }
  return { ok: true, method: "saved", uri: file.uri };
}

export async function pickJsonBackup() {
  const res = await DocumentPicker.getDocumentAsync({
    type: ["application/json", "text/plain"],
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.length) {
    return { canceled: true };
  }
  const file = new File(res.assets[0].uri);
  const text = await file.text();
  return { canceled: false, text, name: res.assets[0].name || "backup.json" };
}
