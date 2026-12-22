import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  AndroidLogo,
  DeviceMobile,
  DownloadSimple,
  ShareNetwork,
  X,
} from '@phosphor-icons/react';
import {
  canPromptInstall,
  isIOS,
  promptInstall,
  subscribeInstall,
} from '../lib/install';

export function InstallSheet({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const canInstall = useSyncExternalStore(subscribeInstall, canPromptInstall, () => false);
  const [working, setWorking] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const ios = isIOS();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  const handleInstall = async () => {
    setWorking(true);
    const outcome = await promptInstall();
    setWorking(false);
    if (outcome === 'accepted') {
      onClose();
    } else if (outcome === 'dismissed') {
      setDismissed(true);
    }
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section
        className="rule-sheet install-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          className="rule-sheet__close"
          aria-label="Закрыть окно установки"
          onClick={onClose}
        >
          <X size={22} weight="bold" />
        </button>

        <div className="install-sheet__head">
          <img
            className="install-sheet__icon"
            src="./icons/icon-192.png"
            width={76}
            height={76}
            alt="Иконка приложения «Слово за слово»"
          />
          <div>
            <span className="rule-card__label">
              <DeviceMobile size={18} weight="bold" />
              Установка на телефон
            </span>
            <h2 id="install-title">Слово за слово</h2>
          </div>
        </div>

        <p className="install-sheet__lead">
          Приложение появится на главном экране с иконкой и будет открываться без интернета и без
          рекламы.
        </p>

        {canInstall && (
          <button
            type="button"
            className="btn btn--primary btn--large btn--wide"
            onClick={handleInstall}
            disabled={working}
          >
            <DownloadSimple size={21} weight="bold" />
            {working ? 'Открываю окно установки…' : 'Установить на этот телефон'}
          </button>
        )}
        {dismissed && (
          <p className="install-sheet__dismissed">
            Окно установки закрыто. Можно установить вручную по инструкции ниже.
          </p>
        )}

        <div className="install-steps">
          <div className="install-step">
            <span className="install-step__icon install-step__icon--green">
              <AndroidLogo size={23} weight="bold" />
            </span>
            <div>
              <strong>Android</strong>
              <p>
                В Chrome или Яндекс Браузере откройте меню (три точки) и выберите «Установить
                приложение» или «Добавить на главный экран».
              </p>
            </div>
          </div>
          <div className="install-step">
            <span className="install-step__icon install-step__icon--sky">
              <ShareNetwork size={23} weight="bold" />
            </span>
            <div>
              <strong>iPhone</strong>
              <p>
                В Safari нажмите «Поделиться», затем «На экран «Домой»» и «Добавить». Приложение
                появится с иконкой.
              </p>
            </div>
          </div>
        </div>

        {!ios && (
          <a
            className="btn btn--secondary btn--large btn--wide install-sheet__apk"
            href="./download/slovo-za-slovo.apk"
            download="slovo-za-slovo.apk"
          >
            <DownloadSimple size={21} weight="bold" />
            Скачать файл APK для Android
          </a>
        )}

        <p className="install-sheet__note">
          {ios
            ? 'На iPhone приложение устанавливается из Safari по инструкции выше: значок появится на экране «Домой».'
            : 'APK подходит только для Android. Если телефон не даёт открыть файл, разрешите установку из этого источника в настройках. При обновлении APK прежнюю версию может понадобиться удалить.'}
        </p>

        <button type="button" className="btn btn--ghost btn--wide" onClick={onClose}>
          Закрыть
        </button>
      </section>
    </div>
  );
}
