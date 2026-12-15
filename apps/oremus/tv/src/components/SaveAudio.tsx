import { useEffect, useRef, useState } from 'react';
import { missingAudioBytes, saveAudio } from '../lib/bundled-assets';
import { Button } from './ui/button';

export function useSaveAudio(open: boolean) {
	const [remaining, setRemaining] = useState(missingAudioBytes);
	const [status, setStatus] = useState('');
	const task = useRef<AbortController | null>(null);
	useEffect(() => {
		if (open) setRemaining(missingAudioBytes());
	}, [open]);
	useEffect(() => () => task.current?.abort(), []);
	if (remaining === null) return null;

	const toggle = async () => {
		if (task.current) {
			task.current.abort();
			return;
		}
		const controller = new AbortController();
		task.current = controller;
		try {
			await saveAudio(controller.signal, (done, total) => setStatus(`Cancel · ${done}/${total} saved`));
			setStatus('');
		} catch {
			setStatus(controller.signal.aborted ? '' : 'Save failed · Retry');
		} finally {
			task.current = null;
			setRemaining(missingAudioBytes());
		}
	};
	const label = remaining ? `Save all audio · ${Math.ceil(remaining / 1_000_000)} MB` : 'Audio saved offline';
	return <Button variant="outline" size="sm" className="w-[236px]" label={status || label} disabled={!remaining && !task.current} onPress={toggle} />;
}
