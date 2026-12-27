import { useState } from 'react';
import { Clock, Copy, Package, Pencil, ShoppingBag, Trash2, TriangleAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { findRegistryBySocial } from '../../lib/joiners';
import { itemDisplayTitle, statusLabel, categoryLabel } from '../../lib/format';
import PhotoThumb from '../shared/PhotoThumb';
import ValueBoxes from '../shared/ValueBoxes';
import OrderItemModal from './OrderItemModal';

export default function ItemCard({ item, showJoinerBadge, unclaimedView, onEdit, onDelete, onDuplicate }) {
  const { registry, registryLoaded, unlocked, itemOrders, itemCategories } = useApp();
  const [ordering, setOrdering] = useState(false);
  const regMatch = showJoinerBadge ? findRegistryBySocial(registry, item.joiner) : null;
  // Until the registry has actually finished its initial load, `regMatch` being empty just
  // means "haven't checked yet", not "not registered" — don't flag a real joiner as unknown.
  const knownUnregistered = registryLoaded && !regMatch;
  const hasPendingOrder = item.unclaimed && itemOrders.some((o) => o.itemId === item.id && o.status === 'PENDENTE');

  return (
    <div className={`item-card${showJoinerBadge && item.unclaimed ? ' is-available' : ''}`}>
      <div className="item-photo-ring">
        <PhotoThumb item={item} fill />
        {item.ceg && <span className="ceg-chip">{item.ceg.split(' ').slice(0, 2).join(' ')}</span>}
      </div>
      <div className="item-content">
        <div className="item-name">{itemDisplayTitle(item)}</div>
        {unlocked && <div className="item-id mono">{item.id}</div>}
        {showJoinerBadge && (
          item.unclaimed
            ? <div className="item-joiner-line"><span className="item-status-available">Disponível</span></div>
            : <div className="item-joiner-line"><span className="item-joiner">{item.joiner}{knownUnregistered && <> <TriangleAlert className="ic" aria-hidden="true" /></>}</span></div>
        )}
        {showJoinerBadge && !item.unclaimed && regMatch && (
          <div className="meta-row">
            <b>{regMatch.apelido}</b>{unlocked && regMatch.nomeCompleto ? ' — ' + regMatch.nomeCompleto : ''}
          </div>
        )}
        {showJoinerBadge && !item.unclaimed && knownUnregistered && (
          <div className="meta-row" style={{ color: 'var(--pink-deep)' }}>Joiner não cadastrado</div>
        )}
        <div className="meta-row"><b>Loja/POB:</b> {item.loja || '—'}</div>
        <div className="badges">
          {item.category && item.category !== '-' && <span className="badge neutral">{categoryLabel(itemCategories, item.category)}</span>}
          {item.grupo && item.grupo !== '-' && <span className="badge neutral">{item.grupo}</span>}
          <span className="badge neutral chip-status">Status: {statusLabel('statusCeg', item.statusCeg)}</span>
          <span className={`badge neutral chip-envio${statusLabel('statusEnvio', item.statusEnvio) === '—' ? ' is-empty' : ''}`}>Envio: {statusLabel('statusEnvio', item.statusEnvio)}</span>
          {item.caixa && item.caixa !== '-' && <span className="badge neutral"><Package className="ic" aria-hidden="true" /> {item.caixa}</span>}
        </div>
        {showJoinerBadge && item.unclaimed && !hasPendingOrder ? (
          <div className="item-buy-row">
            <ValueBoxes item={item} unclaimedView />
            <button className="btn btn-primary btn-buy" onClick={() => setOrdering(true)}>
              <ShoppingBag className="ic" aria-hidden="true" /> Comprar
            </button>
          </div>
        ) : (
          <ValueBoxes item={item} unclaimedView={unclaimedView} />
        )}
        {showJoinerBadge && item.unclaimed && hasPendingOrder && (
          <div className={`meta-row${unclaimedView ? ' order-pending-note' : ''}`} style={unclaimedView ? undefined : { color: '#2F5C40' }}><Clock className="ic" aria-hidden="true" /> Pedido enviado — aguardando aprovação</div>
        )}
        {unlocked && (
          <div className="card-actions">
            <button className="btn btn-ghost" onClick={() => onEdit(item.id)}><Pencil className="ic" aria-hidden="true" /> Editar</button>
            <button className="btn btn-ghost" onClick={() => onDuplicate(item)}><Copy className="ic" aria-hidden="true" /> Duplicar</button>
            <button className="btn btn-danger" onClick={() => onDelete(item.id)}><Trash2 className="ic" aria-hidden="true" /> Remover</button>
          </div>
        )}
      </div>
      {ordering && <OrderItemModal item={item} onClose={() => setOrdering(false)} />}
    </div>
  );
}
