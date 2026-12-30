import type { UploadRejection } from "../constants/upload-rejection"
import { validateUploadFile } from "./validate-upload-file"

/** The chosen files a field takes, and why it refused the others, each reason once. */
export type ChosenFiles<TFile> = {
  acceptedFiles: TFile[]
  rejections: UploadRejection[]
}

/**
 * Splits the chosen files into the ones a field takes and the reasons it refused the others.
 *
 * @param files - The files, with the MIME type and the size the browser reports.
 * @param accept - The MIME types the field accepts, any type when empty.
 * @param maxFileSize - The largest file the media source takes, in bytes.
 * @returns The accepted files in their order, and the reasons.
 */
export const splitChosenFiles = <TFile extends { type: string; size: number }>(
  files: TFile[],
  accept: string[],
  maxFileSize: number
): ChosenFiles<TFile> => {
  const acceptedFiles: TFile[] = []
  const rejections = new Set<UploadRejection>()

  for (const file of files) {
    const check = validateUploadFile(file, accept, maxFileSize)

    if (check.accepted) {
      acceptedFiles.push(file)
    } else {
      rejections.add(check.reason)
    }
  }

  return { acceptedFiles, rejections: [...rejections] }
}
