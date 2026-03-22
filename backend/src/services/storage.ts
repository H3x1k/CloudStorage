import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { File, FileRow } from '../models/File.js';

const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

export async function getUserStoragePath(userId: string | number): Promise<string> {
  const userPath = path.join(STORAGE_PATH, userId.toString());
  await fs.mkdir(userPath, { recursive: true });
  return userPath;
}

export async function saveFile(
  userId: string | number,
  folderId: string | number | null,
  file: Express.Multer.File
): Promise<{ fileId: string; storedName: string }> {
  const userPath = await getUserStoragePath(userId);
  const storedName = `${uuidv4()}-${file.originalname}`;
  const filePath = path.join(userPath, storedName);

  await fs.writeFile(filePath, file.buffer);

  const fileDoc = File.create({
    userId: typeof userId === 'string' ? parseInt(userId, 10) : userId,
    originalName: file.originalname,
    storedName,
    mimeType: file.mimetype,
    size: file.size,
    folderId: folderId ? (typeof folderId === 'string' ? parseInt(folderId, 10) : folderId) : null,
  });

  return { fileId: fileDoc.id.toString(), storedName };
}

export async function getFilePath(userId: string | number, fileId: string | number): Promise<string | null> {
  const fileDoc = File.findByIdAndUser(
    typeof fileId === 'string' ? parseInt(fileId, 10) : fileId,
    typeof userId === 'string' ? parseInt(userId, 10) : userId
  );
  if (!fileDoc) return null;
  return path.join(STORAGE_PATH, userId.toString(), fileDoc.storedName);
}

export async function deleteFile(userId: string | number, fileId: string | number): Promise<boolean> {
  const fileDoc = File.findByIdAndUser(
    typeof fileId === 'string' ? parseInt(fileId, 10) : fileId,
    typeof userId === 'string' ? parseInt(userId, 10) : userId
  );
  if (!fileDoc) return false;

  const filePath = path.join(STORAGE_PATH, userId.toString(), fileDoc.storedName);
  await fs.unlink(filePath).catch(() => {});
  File.delete(typeof fileId === 'string' ? parseInt(fileId, 10) : fileId);
  return true;
}

export async function listFiles(userId: string | number) {
  const files = File.findByUser(typeof userId === 'string' ? parseInt(userId, 10) : userId);
  return files.map(f => File.toResponse(f));
}

export async function getFileInfo(userId: string | number, fileId: string | number) {
  const file = File.findByIdAndUser(
    typeof fileId === 'string' ? parseInt(fileId, 10) : fileId,
    typeof userId === 'string' ? parseInt(userId, 10) : userId
  );
  return file ? File.toResponse(file) : undefined;
}
