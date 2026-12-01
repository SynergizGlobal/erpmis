import React, { useRef, useState, useEffect } from 'react';
import './CameraCapture.css';

export default function CameraCapture({
	facingMode = 'user',
	onCapture,
	onCancel
}) {
	const videoRef = useRef(null);
	const canvasRef = useRef(null);
	const streamRef = useRef(null);

	const [captured, setCaptured] = useState(false);
	const [imageData, setImageData] = useState(null);

	// Start camera
	const startCamera = async () => {
		try {
			// stopCamera();

			 if (streamRef.current) return;

			const mediaStream = await navigator.mediaDevices.getUserMedia({
				video: { facingMode }
			});

			streamRef.current = mediaStream;

			if (videoRef.current) {
				videoRef.current.srcObject = mediaStream;

				videoRef.current.onloadedmetadata = async () => {
					try {
						await videoRef.current.play();
					} catch (e) {
						console.error("Video play error", e);
					}
				};
			}
		} catch (err) {
			console.error(err);

			if (
				err.name === "NotAllowedError" ||
				err.name === "PermissionDeniedError"
			) {
				alert("Camera permission denied.");
			} else {
				console.error("Camera startup error", err);
			}
		}
	};

	// Stop camera completely
	const stopCamera = () => {

		if (videoRef.current) {
			videoRef.current.pause();

			videoRef.current.srcObject = null;

			videoRef.current.onloadedmetadata = null;
		}

		if (streamRef.current) {
			streamRef.current.getTracks().forEach(track => track.stop());

			streamRef.current = null;
		}
	};

	useEffect(() => {
		startCamera();

		return () => {
			stopCamera();
		};
	}, [facingMode]);

	// Capture image
	const handleCapture = () => {
		const video = videoRef.current;
		const canvas = canvasRef.current;

		if (!video || !canvas) return;

		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;

		const context = canvas.getContext('2d');

		context.drawImage(video, 0, 0);

		const dataUrl = canvas.toDataURL('image/jpeg');

		setImageData(dataUrl);
		setCaptured(true);

		// stop camera after capture
		stopCamera();
	};

	// Confirm image
	const handleConfirm = () => {
		onCapture(imageData);

		stopCamera();
	};

	// Cancel popup
	const handleCancel = () => {
		stopCamera();

		onCancel();
	};

	// Retake image
	const handleRetake = async () => {
		setCaptured(false);
		setImageData(null);

		await startCamera();
	};

	return (
		<div className="camera-popup">
			<div className="camera-container">
				{!captured ? (
					<>
						<video
							ref={videoRef}
							autoPlay
							muted
							playsInline
							className="camera-video"
						/>

						<div className="camera-actions">
							<button
								type="button"
								className="camera-btn"
								onClick={handleCapture}
							>
								Capture
							</button>

							<button
								type="button"
								className="camera-btn cancel-btn"
								onClick={handleCancel}
							>
								Cancel
							</button>
						</div>
					</>
				) : (
					<>
						<img
							src={imageData}
							alt="Captured"
							className="captured-image"
						/>

						<div className="camera-actions">
							<button
								type="button"
								className="camera-btn"
								onClick={handleConfirm}
							>
								Use Photo
							</button>

							<button
								type="button"
								className="camera-btn"
								onClick={handleRetake}
							>
								Retake
							</button>
						</div>
					</>
				)}
			</div>

			<canvas
				ref={canvasRef}
				style={{ display: 'none' }}
			/>
		</div>
	);
}