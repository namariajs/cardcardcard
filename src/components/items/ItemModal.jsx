import { Camera, Check, Image as ImageIcon, Lightbulb, Link as LinkIcon, Trash2, TriangleAlert, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { resolveJoinerInput } from '../../lib/joiners';
import { genId, genCategoryId } from '../../lib/format';
import { STATUS_CEG, STATUS_ENVIO, PAG_OPTIONS, PAYMENT_FIELDS, BLANK_ITEM } from '../../lib/constants';
import { resizeImageFile, loadPhoto } from '../../lib/storage';
import Modal from '../shared/Modal';
import AutocompleteInput from '../shared/AutocompleteInput';

const BLANK = BLANK_ITEM;

// Fields a duplicate keeps from its source item — everything else (joiner, payment
// status/deadlines, freteInter/taxa values, envio/caixa/rastreio/notes) starts fresh on the copy.
const DUPLICATE_FIELDS = ['itemName', 'category', 'grupo', 'membro', 'ceg', 'loja', 'tipo', 'statusCeg', 'valorItem'];

export default function ItemModal({ itemId, duplicateFrom, onClose }) {
  const { items, registry, itemCategories, upsertItemCategory, upsertItem, setItemPhoto, clearItemPhoto } = useApp();
  const existing = itemId ? items.find((i) => i.id === itemId) : null;

  const [form, setForm] = useState(() => {
    if (existing) return { ...existing };
    if (duplicateFrom) {
      const copied = {};
      DUPLICATE_FIELDS.forEach((f) => { copied[f] = duplicateFrom[f]; });
      return { ...BLANK, ...copied, id: genId() };
    }
    return { ...BLANK, id: genId() };
  });
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoDraft, setPhotoDraft] = useState({ dataUrl: null, remove: false });
  const [trackMsg, setTrackMsg] = useState(null);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [quantity, setQuantity] = useState('1');

  useEffect(() => {
    if (existing?.hasPhoto) {
      loadPhoto(existing.id).then((u) => setPhotoUrl(u));
    } else if (duplicateFrom?.hasPhoto) {
      // Copying the photo happens as part of Save (via photoDraft, like a fresh upload)
      // so nothing is written to storage if the GOM cancels out of the duplicate.
      loadPhoto(duplicateFrom.id).then((u) => {
        if (u) { setPhotoUrl(u); setPhotoDraft({ dataUrl: u, remove: false }); }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const joinerHint = useMemo(() => {
    const r = resolveJoinerInput(registry, form.joiner);
    if (!r.value) return null;
    if (r.match) return { text: <><Check className="ic" aria-hidden="true" /> Cadastrado: {r.match.apelido}{r.match.nomeCompleto ? ' — ' + r.match.nomeCompleto : ''} ({r.match.social})</>, color: '#2F5C40' };
    if (r.viaPhone) return { text: <><TriangleAlert className="ic" aria-hidden="true" /> Telefone não encontrado no Cadastro de Joiners</>, color: 'var(--pink-deep)' };
    return { text: <><TriangleAlert className="ic" aria-hidden="true" /> Este @ ainda não está no Cadastro de Joiners</>, color: 'var(--pink-deep)' };
  }, [form.joiner, registry]);

  const joinerOptions = useMemo(() => registry.map((r) => ({ value: r.social, label: `${r.apelido}${r.phone ? ' — ' + r.phone : ''}` })), [registry]);
  const grupoOptions = useMemo(() => [...new Set(items.map((i) => i.grupo).filter((g) => g && g !== '-'))].sort(), [items]);
  const membroOptions = useMemo(() => [...new Set(items.map((i) => i.membro).filter((m) => m && m !== '-'))].sort(), [items]);
  const cegOptions = useMemo(() => [...new Set(items.map((i) => i.ceg).filter((c) => c && c.trim()))].sort(), [items]);
  const caixaOptions = useMemo(() => [...new Set(items.map((i) => i.caixa).filter((c) => c && c !== '-'))].sort(), [items]);

  function set(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  function handleAddCategory() {
    const label = newCategoryName.trim();
    if (!label) return;
    const id = genCategoryId();
    upsertItemCategory({ id, label });
    set('category', id);
    setNewCategoryName('');
    setAddingCategory(false);
  }

  function handleJoinerBlur() {
    const r = resolveJoinerInput(registry, form.joiner);
    if (r.viaPhone && r.match) set('joiner', r.match.social);
  }

  async function handlePhotoChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file);
      setPhotoDraft({ dataUrl, remove: false });
      setPhotoUrl(dataUrl);
    } catch {
      alert('Não foi possível carregar essa imagem.');
    }
  }

  function handleRemovePhoto() {
    setPhotoDraft({ dataUrl: null, remove: true });
    setPhotoUrl(null);
  }

  function openCorreios() {
    const code = (form.rastreio || '').trim();
    if (!code || code === '-') { alert('Informe um código de rastreio primeiro.'); return; }
    window.open('https://rastreamento.correios.com.br/app/index.php?objetos=' + encodeURIComponent(code), '_blank');
  }

  function markDelivered() {
    set('statusEnvio', 'ENTREGUE');
    setTrackMsg({ text: 'Status de envio marcado como Entregue. Clique em salvar para confirmar.', kind: 'ok' });
  }

  async function handleSave() {
    const joinerResolved = resolveJoinerInput(registry, form.joiner);
    const hasJoiner = !!joinerResolved.value;
    const base = {
      ...form,
      // "No joiner" and "unclaimed/disponível" are always the same thing — a blank joiner
      // always means unclaimed, and assigning a real joiner always clears it.
      joiner: hasJoiner ? joinerResolved.value : '',
      unclaimed: !hasJoiner,
      itemName: (form.itemName || '').trim() || 'Item sem nome',
      grupo: (form.grupo || '').trim() || '-',
      membro: (form.membro || '').trim() || '-',
      ceg: (form.ceg || '').trim(),
      loja: (form.loja || '').trim(),
      valorItem: parseFloat(String(form.valorItem).replace(',', '.')) || 0,
      valorFreteInter: parseFloat(String(form.valorFreteInter).replace(',', '.')) || 0,
      valorTaxa: parseFloat(String(form.valorTaxa).replace(',', '.')) || 0,
      rastreio: (form.rastreio || '').trim() || '-',
      caixa: (form.caixa || '').trim() || '-',
      prazoItem: form.prazoItem || null,
      prazoFreteInter: form.prazoFreteInter || null,
      prazoTaxa: form.prazoTaxa || null,
      hasPhoto: existing ? !!existing.hasPhoto : false,
    };

    // paidAt tracks the moment each field actually became PAGO, so the late fee freezes
    // there instead of continuing to grow — stamp it on the PENDENTE→PAGO transition and
    // clear it if a field is reverted back to PENDENTE.
    PAYMENT_FIELDS.forEach((f) => {
      if (base[f.pagField] === 'PAGO') {
        if (!existing || existing[f.pagField] !== 'PAGO') base[f.paidAtField] = new Date().toISOString();
      } else {
        base[f.paidAtField] = null;
      }
    });

    // Quantity only applies to fresh items (add or duplicate) — editing an existing one
    // always saves exactly that one item, keeping its own id.
    const count = existing ? 1 : Math.max(1, parseInt(quantity, 10) || 1);
    const ids = count > 1 ? Array.from({ length: count }, () => genId()) : [base.id];

    for (const id of ids) {
      const newItem = { ...base, id };
      if (photoDraft.dataUrl) {
        await setItemPhoto(id, photoDraft.dataUrl);
        newItem.hasPhoto = true;
        newItem.photoPending = false;
      } else if (photoDraft.remove) {
        await clearItemPhoto(id);
        newItem.hasPhoto = false;
        newItem.photoPending = true;
      } else if (!existing) {
        // Brand-new item, no photo attached at all — flag it; editing an existing item
        // without touching its photo leaves newItem.photoPending as whatever it already was.
        newItem.photoPending = true;
      }
      upsertItem(newItem);
    }

    onClose();
  }

  const showInterFields = form.tipo === 'CEG_INTER';
  const showCaixaHint = form.statusCeg === 'CAMINHO_BRASIL';
  const qtyToCreate = existing ? 1 : Math.max(1, parseInt(quantity, 10) || 1);

  return (
    <Modal onClose={onClose}>
      <h3>{itemId ? 'Editar item' : duplicateFrom ? 'Duplicar item' : 'Adicionar item'}</h3>
      <p className="hint">{qtyToCreate > 1 ? `${qtyToCreate} IDs serão gerados automaticamente` : <>ID: <span className="mono">{form.id}</span></>}</p>
      <div className="form-grid">
        {!existing && (
          <div className="field">
            <label>Quantidade</label>
            <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
        )}
        <div className="field full">
          <label>Foto do item</label>
          <div className="photo-upload-row">
            <div className="photo-preview">{photoUrl ? <img src={photoUrl} alt="" /> : <span><ImageIcon className="ic" aria-hidden="true" /></span>}</div>
            <div className="photo-upload-actions">
              <input type="file" id="photoInput" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoChange} />
              <button type="button" className="btn btn-ghost" onClick={() => document.getElementById('photoInput').click()}><Camera className="ic" aria-hidden="true" /> Escolher foto</button>
              {(existing?.hasPhoto || photoUrl) && (
                <button type="button" className="btn btn-danger" onClick={handleRemovePhoto}><Trash2 className="ic" aria-hidden="true" /> Remover foto</button>
              )}
            </div>
          </div>
        </div>

        <div className="field">
          <label>Joiner (@ ou telefone)</label>
          <AutocompleteInput placeholder="@usuario ou (11) 91234-5678"
            value={form.joiner} onChange={(v) => set('joiner', v)} onBlur={handleJoinerBlur} options={joinerOptions} />
          {joinerHint && <div style={{ fontSize: 11, marginTop: 4, color: joinerHint.color }}>{joinerHint.text}</div>}
        </div>

        <div className="field">
          <label>Categoria do item</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <select style={{ flex: 1 }} value={form.category} onChange={(e) => set('category', e.target.value)}>
              <option value="-">—</option>
              {itemCategories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <button type="button" className="btn btn-ghost" style={{ padding: '9px 12px' }}
              title="Nova categoria" onClick={() => setAddingCategory((v) => !v)}>+</button>
          </div>
          {addingCategory && (
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <input type="text" placeholder="Nome da nova categoria" autoFocus style={{ flex: 1 }}
                value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddCategory(); if (e.key === 'Escape') { setAddingCategory(false); setNewCategoryName(''); } }} />
              <button type="button" className="btn btn-sage" style={{ padding: '7px 12px' }} onClick={handleAddCategory} aria-label="Salvar" title="Salvar"><Check className="ic" aria-hidden="true" /></button>
              <button type="button" className="btn btn-ghost" style={{ padding: '7px 12px' }} onClick={() => { setAddingCategory(false); setNewCategoryName(''); }} aria-label="Cancelar" title="Cancelar"><X className="ic" aria-hidden="true" /></button>
            </div>
          )}
        </div>

        <div className="field">
          <label>Item</label>
          <input placeholder="Ex: Photocard, Keyring, Álbum..." value={form.itemName} onChange={(e) => set('itemName', e.target.value)} />
        </div>

        <div className="field">
          <label>Grupo</label>
          <AutocompleteInput placeholder="Ex: ZB1"
            value={form.grupo === '-' ? '' : form.grupo} onChange={(v) => set('grupo', v)} options={grupoOptions} />
        </div>

        <div className="field">
          <label>Membro</label>
          <AutocompleteInput placeholder="Ex: Han"
            value={form.membro === '-' ? '' : form.membro} onChange={(v) => set('membro', v)} options={membroOptions} />
        </div>

        <div className="field">
          <label>CEG</label>
          <AutocompleteInput placeholder="CEG..." value={form.ceg} onChange={(v) => set('ceg', v)} options={cegOptions} />
        </div>

        <div className="field">
          <label>Loja / POB</label>
          <input placeholder="Loja" value={form.loja} onChange={(e) => set('loja', e.target.value)} />
        </div>

        <div className="field full">
          <label>Tipo</label>
          <select value={form.tipo} onChange={(e) => set('tipo', e.target.value)}>
            <option value="CEG_INTER">CEG Inter</option>
            <option value="CEG_NACIONAL">CEG Nacional</option>
            <option value="VENDA">Venda</option>
          </select>
        </div>

        <div className="field">
          <label>Valor item (R$)</label>
          <input value={form.valorItem} onChange={(e) => set('valorItem', e.target.value)} />
        </div>
        <div className="field">
          <label>Pagamento item</label>
          <select value={form.pagItem} onChange={(e) => set('pagItem', e.target.value)}>
            {PAG_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Prazo Item</label>
          <input type="date" value={form.prazoItem || ''} onChange={(e) => set('prazoItem', e.target.value || null)} />
        </div>

        {showInterFields && (
          <>
            <div className="field">
              <label>Frete internacional (R$)</label>
              <input value={form.valorFreteInter} onChange={(e) => set('valorFreteInter', e.target.value)} />
            </div>
            <div className="field">
              <label>Pagamento frete inter.</label>
              <select value={form.pagFreteInter} onChange={(e) => set('pagFreteInter', e.target.value)}>
                {PAG_OPTIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Prazo Frete Inter</label>
              <input type="date" value={form.prazoFreteInter || ''} onChange={(e) => set('prazoFreteInter', e.target.value || null)} />
            </div>
            <div className="field">
              <label>Taxa (R$)</label>
              <input value={form.valorTaxa} onChange={(e) => set('valorTaxa', e.target.value)} />
            </div>
            <div className="field">
              <label>Pagamento taxa</label>
              <select value={form.pagTaxa} onChange={(e) => set('pagTaxa', e.target.value)}>
                {PAG_OPTIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Prazo Taxa</label>
              <input type="date" value={form.prazoTaxa || ''} onChange={(e) => set('prazoTaxa', e.target.value || null)} />
            </div>
          </>
        )}

        <div className="field">
          <label>Status CEG</label>
          <select value={form.statusCeg} onChange={(e) => set('statusCeg', e.target.value)}>
            {Object.entries(STATUS_CEG).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Status envio</label>
          <select value={form.statusEnvio} onChange={(e) => set('statusEnvio', e.target.value)}>
            {Object.entries(STATUS_ENVIO).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>

        <div className="field full">
          <label>Caixa (lote de envio)</label>
          <AutocompleteInput placeholder="Ex: Caixa 3"
            value={form.caixa === '-' ? '' : form.caixa} onChange={(v) => set('caixa', v)} options={caixaOptions} />
          <div className="caixa-hint">{showCaixaHint ? <><Lightbulb className="ic" aria-hidden="true" /> Este item está a caminho do Brasil — associe a uma caixa para acompanhar o lote.</> : ''}</div>
        </div>

        <div className="field full">
          <label>Rastreio</label>
          <input placeholder="-" value={form.rastreio} onChange={(e) => set('rastreio', e.target.value)} />
          <div className="track-row">
            <button className="btn btn-outline" type="button" onClick={openCorreios}><LinkIcon className="ic" aria-hidden="true" /> Ver nos Correios</button>
            <button className="btn btn-sage" type="button" onClick={markDelivered}><Check className="ic" aria-hidden="true" /> Marcar como entregue</button>
          </div>
          {trackMsg && <div className={`track-msg ${trackMsg.kind}`}>{trackMsg.text}</div>}
        </div>
      </div>
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={handleSave}>
          {itemId ? 'Salvar alterações' : qtyToCreate > 1 ? `Adicionar ${qtyToCreate} itens` : 'Adicionar item'}
        </button>
      </div>
    </Modal>
  );
}
