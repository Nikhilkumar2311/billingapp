import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";

const imageFolder = `${FileSystem.documentDirectory}item-images/`;

const extensionFromUri = (uri: string) => {
  const clean = uri.split("?")[0];
  const extension = clean.includes(".") ? clean.split(".").pop() : "jpg";
  return extension || "jpg";
};

const persistImage = async (uri: string) => {
  await FileSystem.makeDirectoryAsync(imageFolder, { intermediates: true });
  const target = `${imageFolder}item-${Date.now()}.${extensionFromUri(uri)}`;
  await FileSystem.copyAsync({ from: uri, to: target });
  return target;
};

export const pickItemImageFromGallery = async () => {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Gallery permission is required to choose an item photo.");
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    quality: 0.75,
    aspect: [1, 1]
  });

  if (result.canceled) {
    return null;
  }

  return persistImage(result.assets[0].uri);
};

export const captureItemImage = async () => {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Camera permission is required to capture an item photo.");
  }

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    quality: 0.75,
    aspect: [1, 1]
  });

  if (result.canceled) {
    return null;
  }

  return persistImage(result.assets[0].uri);
};
