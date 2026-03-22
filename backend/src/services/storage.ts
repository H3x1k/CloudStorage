import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { File } from '../models/File.js';

const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

export async function getUserStoragePath(userId: string): Promise<string> {
  const userPath = path.join(STORAGE_PATH, userId.toString());
  await fs.mkdir(userPath, { recursive: true });
  return userPath;
}

export async function saveFile(
  userId: string,
  folderId: string | null,
  file: Express.Multer.File
): Promise<{ fileId: string; storedName: string }> {
  const userPath = await getUserStoragePath(userId);
  const storedName = `${uuidv4()}-${file.originalname}`;
  const filePath = path.join(userPath, storedName);

  await fs.writeFile(filePath, file.buffer);

  const fileDoc = await File.create({
    userId,
    originalName: file.originalname,
    storedName,
    mimeType: file.mimetype,
    size: file.size,
    folderId,
  });

  return { fileId: fileDoc._id.toString(), storedName };
}

export async function getFilePath(userId: string, fileId: string): Promise<string | null> {
  const fileDoc = await File.findOne({ _id: fileId, userId });
  if (!fileDoc) return null;
  return path.join(STORAGE_PATH, userId, fileDoc.storedName);
}

export async function deleteFile(userId: string, fileId: string): Promise<boolean> {
  const fileDoc = await File.findOne({ _id: fileId, userId });
  if (!fileDoc) return false;

  const filePath = path.join(STORAGE_PATH, userId, fileDoc.storedName);
  await fs.unlink(filePath).catch(() => {});
  await fileDoc.deleteOne();
  return true;
}

export async function listFiles(userId: string) {
  return File.find({ userId }).sort({ uploadedAt: -1 });
}

export async function getFileInfo(userId: string, fileId: string) {
  return File.findOne({ _id: fileId, userId });
}
