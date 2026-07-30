import { useState, useRef } from 'react';

const SURPRISE_TYPES = [
  { id: 'birthday', emoji: '🎂', label: 'Birthday' },
  { id: 'love', emoji: '❤️', label: 'I Love You' },
  { id: 'anniversary', emoji: '🌸', label: 'Anniversary' },
  { id: 'graduation', emoji: '🎓', label: 'Graduation' },
  { id: 'congrats', emoji: '🎉', label: 'Congrats' },
  { id: 'custom', emoji: '🎊', label: 'Custom' },
];

const THEMES = [
  { id: 'romantic', emoji: '🌙', label: 'Romantic Night' },
  { id: 'forest', emoji: '🦋', label: 'Fantasy Forest' },
  { id: 'galaxy', emoji: '🌌', label: 'Galaxy' },
  { id: 'birthday', emoji: '🎈', label: 'Birthday' },
  { id: 'palace', emoji: '👑', label: 'Royal Palace' },
];

export default function SetupScreen({ onStart }) {
  const [surpriseType, setSurpriseType] = useState('birthday');
  const [bgTheme, setBgTheme] = useState('romantic');
  const [recipientName, setRecipientName] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      const url = URL.createObjectURL(file);
      setPhotoPreview(url);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleStart = () => {
    onStart({
      surpriseType,
      bgTheme,
      recipientName: recipientName.trim(),
      customMessage: customMessage.trim(),
      photoUrl: photoPreview,
    });
  };

  return (
    <div className="setup-screen" id="setup-screen">
      <div className="setup-container">
        <div className="setup-header">
          <span className="emoji">🏹</span>
          <h1>Arrow of Surprise</h1>
          <p>Create a magical surprise experience</p>
        </div>

        {/* Surprise Type */}
        <div className="setup-section">
          <label htmlFor="surprise-type">Choose Your Surprise</label>
          <div className="surprise-grid" id="surprise-type">
            {SURPRISE_TYPES.map(type => (
              <button
                key={type.id}
                className={`surprise-card${surpriseType === type.id ? ' active' : ''}`}
                onClick={() => setSurpriseType(type.id)}
                id={`surprise-${type.id}`}
              >
                <span className="emoji">{type.emoji}</span>
                <span className="label">{type.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Background Theme */}
        <div className="setup-section">
          <label htmlFor="bg-theme">Background Theme</label>
          <div className="theme-grid" id="bg-theme">
            {THEMES.map(t => (
              <button
                key={t.id}
                className={`theme-card ${t.id}${bgTheme === t.id ? ' active' : ''}`}
                onClick={() => setBgTheme(t.id)}
                id={`theme-${t.id}`}
              >
                <span className="emoji">{t.emoji}</span>
                <span className="label">{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recipient Name */}
        <div className="setup-section">
          <label htmlFor="recipient-name">Recipient Name</label>
          <input
            type="text"
            id="recipient-name"
            className="input-field"
            placeholder="e.g. Emily"
            value={recipientName}
            onChange={e => setRecipientName(e.target.value)}
            maxLength={30}
          />
        </div>


        {/* Photo Upload */}
        <div className="setup-section">
          <label>Add a Photo</label>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handlePhotoChange}
            id="photo-upload"
            className="file-input-hidden"
          />
          {!photoPreview ? (
            <button
              className="photo-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              id="photo-upload-btn"
            >
              <span className="upload-icon">📷</span>
              <span>Choose Photo</span>
            </button>
          ) : (
            <div className="photo-preview-container">
              <img src={photoPreview} alt="Preview" className="photo-preview" />
              <button className="photo-remove-btn" onClick={removePhoto} id="photo-remove-btn">
                ✕
              </button>
            </div>
          )}
        </div>


        {/* Start Button */}
        <button
          className="start-btn"
          onClick={handleStart}
          id="start-experience-btn"
        >
          ✨ Start Experience
        </button>
      </div>
    </div>
  );
}
