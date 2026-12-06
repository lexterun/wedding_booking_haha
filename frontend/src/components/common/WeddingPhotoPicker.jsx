import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import weddingVenue from '../../assets/images/wedding-venue.jpg';

export default function WeddingPhotoPicker({ weddingId }) {
  const photoInput = useRef(null);
  const notify = useToast();
  const storageKey = `planifyher-wedding-photo-${weddingId}`;
  const [photo, setPhoto] = useState(weddingVenue);

  useEffect(() => {
    setPhoto(localStorage.getItem(storageKey) || weddingVenue);
  }, [storageKey]);

  function changePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file.', 'error');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Please choose an image smaller than 5 MB.', 'error');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const image = String(reader.result || '');
        localStorage.setItem(storageKey, image);
        setPhoto(image);
        notify('Wedding photo updated.');
      } catch {
        notify('The selected image is too large to save in this browser.', 'error');
      }
    };
    reader.onerror = () => notify('The selected image could not be read.', 'error');
    reader.readAsDataURL(file);
  }

  return (
    <div className="wedding-photo">
      <img src={photo} alt="Wedding venue" />
      <input ref={photoInput} type="file" accept="image/*" onChange={changePhoto} hidden />
      <button type="button" onClick={() => photoInput.current?.click()}>
        <Heart size={13} /> Change Photo
      </button>
    </div>
  );
}
