package com.er.erbackend.service;

import java.io.IOException;

/**
 * Gives the extraction module the bytes of an uploaded BOQ file.
 *
 * Implement this with whatever your upload / download endpoint already uses
 * (disk, database blob, object storage). LocalDiskBoqFileStore is a ready default that reads
 * {boq.file-root}/{fileId}; mark your own implementation @Primary to replace it.
 */
public interface BoqFileStore {
    byte[] load(String fileId) throws IOException;
}
