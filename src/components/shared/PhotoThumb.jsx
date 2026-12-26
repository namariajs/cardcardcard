import { Camera, Image as ImageIcon } from 'lucide-react';
import { useItemPhoto } from '../../hooks/useItemPhoto';

export default function PhotoThumb({ item, size = 130, fill = false }) {
  const url = useItemPhoto(item);
  return (
    <div className={`item-photo-wrap${fill ? ' fill' : ''}`} style={fill ? undefined : { flex: `0 0 ${size}px`, width: size }}>
      {url ? (
        <img src={url} alt="" />
      ) : item.photoPending ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: fill ? 40 : Math.round(size * 0.34) }}><Camera className="ic" aria-hidden="true" /></span>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--pink-deep)', textAlign: 'center', lineHeight: 1.2, padding: '0 4px' }}>Foto pendente</span>
        </div>
      ) : (
        <span><ImageIcon className="ic" aria-hidden="true" /></span>
      )}
    </div>
  );
}
