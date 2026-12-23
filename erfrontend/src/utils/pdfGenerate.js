import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as pdfjsLib from "pdfjs-dist";
import { PDFDocument } from "pdf-lib";

// Worker (Compatible with pdfjs-dist@3.11.174)
import worker from "pdfjs-dist/build/pdf.worker.entry";

pdfjsLib.GlobalWorkerOptions.workerSrc = worker;

/** Convert File/Blob → Base64 */
export const toBase64 = (fileOrBlob) =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result);
		reader.onerror = reject;
		reader.readAsDataURL(fileOrBlob);
	});

/** Convert PDF → Images (All Pages) */
export async function pdfToImages(file) {
	const arrayBuffer = await file.arrayBuffer();

	// Validate PDF
	await PDFDocument.load(arrayBuffer);

	const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
	const images = [];

	for (let i = 1; i <= pdf.numPages; i++) {
		const page = await pdf.getPage(i);
		const viewport = page.getViewport({ scale: 1.5 });

		const canvas = document.createElement("canvas");
		const context = canvas.getContext("2d");

		canvas.width = viewport.width;
		canvas.height = viewport.height;

		await page.render({
			canvasContext: context,
			viewport,
		}).promise;

		images.push(canvas.toDataURL("image/jpeg"));
	}

	return images;
}

/** Normalize image input into Base64 */
export const normalizeImage = async (img) => {
	if (!img) return null;

	if (typeof img === "string" && img.startsWith("data:image")) {
		return img;
	}

	if (img instanceof File || img instanceof Blob) {
		return await toBase64(img);
	}

	console.warn("Unsupported image:", img);
	return null;
};

/** Convert first page of PDF → Image */
export const pdfToImage = async (file) => {
	const arrayBuffer = await file.arrayBuffer();

	const pdf = await pdfjsLib.getDocument({
		data: arrayBuffer,
	}).promise;

	const page = await pdf.getPage(1);
	const viewport = page.getViewport({ scale: 2 });

	const canvas = document.createElement("canvas");
	const ctx = canvas.getContext("2d");

	canvas.width = viewport.width;
	canvas.height = viewport.height;

	await page.render({
		canvasContext: ctx,
		viewport,
	}).promise;

	return canvas.toDataURL("image/jpeg");
};

/** Generate Offline Inspection PDF */
export const generateOfflineInspectionPdf = async ({
	selfieImage,
	galleryImages = [],
	testReportFile,
	enclosureImages = [],
}) => {
	const doc = new jsPDF();

	let y = 20;

	doc.setFontSize(16);
	doc.text("Offline Inspection Report", 14, y);
	y += 10;

	// Selfie
	if (selfieImage) {
		const img = await normalizeImage(selfieImage);

		if (img) {
			doc.setFontSize(12);
			doc.text("Selfie Image:", 14, y);
			y += 5;

			doc.addImage(img, "JPEG", 14, y, 60, 60);
			y += 70;
		}
	}

	// Gallery
	if (galleryImages.length) {
		doc.setFontSize(12);
		doc.text("Gallery Images:", 14, y);
		y += 5;

		let x = 14;
		let maxHeight = 0;

		for (let i = 0; i < galleryImages.length; i++) {
			const img = await normalizeImage(galleryImages[i]);

			if (!img) continue;

			doc.addImage(img, "JPEG", x, y, 60, 60);

			maxHeight = Math.max(maxHeight, 60);

			if ((i + 1) % 2 === 0) {
				x = 14;
				y += maxHeight + 10;
				maxHeight = 0;
			} else {
				x += 70;
			}

			if (y > 250) {
				doc.addPage();
				y = 20;
				x = 14;
			}
		}
	}

	// Test Report
	if (testReportFile) {
		doc.addPage();

		doc.setFontSize(14);
		doc.text("Test Report", 14, 20);

		if (testReportFile.type === "application/pdf") {
			const pdfImages = await pdfToImages(testReportFile);

			let py = 40;

			for (const img of pdfImages) {
				if (py > 250) {
					doc.addPage();
					py = 20;
				}

				doc.addImage(img, "JPEG", 14, py, 80, 80);
				py += 90;
			}
		} else {
			const img = await normalizeImage(testReportFile);

			if (img) {
				doc.addImage(img, "JPEG", 14, 40, 80, 80);
			}
		}
	}

	// Enclosures
	if (enclosureImages.length) {
		doc.addPage();

		doc.setFontSize(14);
		doc.text("Enclosures", 14, 20);

		let py = 40;

		for (const enc of enclosureImages) {
			doc.text(`• ${enc.enclosureName}`, 14, py);
			py += 10;

			if (!enc.file) continue;

			if (enc.file.type === "application/pdf") {
				const pdfImages = await pdfToImages(enc.file);

				for (const img of pdfImages) {
					if (py > 250) {
						doc.addPage();
						py = 20;
					}

					doc.addImage(img, "JPEG", 14, py, 80, 80);
					py += 90;
				}
			} else {
				const img = await normalizeImage(enc.file);

				if (img) {
					if (py > 250) {
						doc.addPage();
						py = 20;
					}

					doc.addImage(img, "JPEG", 14, py, 80, 80);
					py += 90;
				}
			}
		}
	}

	return doc;
};