import { ENV } from '../config/env.js';
import { getParentIssueDetails, createLinkedBug } from '../services/jiraService.js';
import { detectPageLocale } from './assets.js';

const PISTOL_QUEUE_KEY = 'bextool_pistol_audit_queue';

// Custom fields exclusivos del módulo Pistol
// IMPORTANTE: Ajusta los IDs de customfield_13292 y customfield_13293 ("Issue") según los IDs de tu instancia Jira
const PISTOL_ISSUE_TYPE_FIELD = {
  customfield_13293: { id: '16845' }, // Puedes cambiar a { id: 'ID_DE_ISSUE' } si Jira requiere el ID numérico
  customfield_14327: { id: '17879' },   // High (o ajusta según severidad de Issue)
};

const PISTOL_CATEGORY_METADATA = {
  customfield_13292: { id: '16829' }, // O { id: 'ID_OPCION_METADATA' }
};

const PISTOL_CATEGORY_HREFLANG = {
  customfield_13292: { id: '16831' }, // O { id: 'ID_OPCION_HREFLANG' }
};

// Mapa condicional: Team -> Opción de customfield_14394
const TEAM_TO_CF14394_MAP = {
  // 'Nombre exacto del Team': { id: '12345' },
  'BEX - LATAM Web': { id: '18102'},
  'BEX EUROPE Web': { id: '18096'},
  'BEX NA + Others WEB': { id: '18098'},
  'BEX Hills team': { id: '18101'},
};

// =========================================================================
// UTILIDADES DE COLA Y FORMATO
// =========================================================================
function getPistolQueue() {
  try {
    const raw = localStorage.getItem(PISTOL_QUEUE_KEY);
    return raw ? JSON.parse(raw) : { parentKey: '', items: [] };
  } catch {
    return { parentKey: '', items: [] };
  }
}

function savePistolQueue(queue) {
  localStorage.setItem(PISTOL_QUEUE_KEY, JSON.stringify(queue));
}

function clearPistolQueue() {
  localStorage.removeItem(PISTOL_QUEUE_KEY);
}

function resolveCustomField14394(teamName, teamId) {
  if (!teamName && !teamId) return undefined;
  const normalizedName = (teamName || '').toLowerCase().trim();
  for (const [key, optionValue] of Object.entries(TEAM_TO_CF14394_MAP)) {
    if (key.toLowerCase().trim() === normalizedName || key === teamId) {
      return optionValue;
    }
  }
  return undefined;
}

function addBusinessDays(businessDaysToAdd) {
  const date = new Date();
  let added = 0;
  while (added < businessDaysToAdd) {
    date.setDate(date.getDate() + 1);
    const dayOfWeek = date.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) added++;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatLanguageCountry(locale) {
  const normalized = (locale || '').trim().replace('_', '-');
  const parts = normalized.split('-');
  if (parts.length === 2) {
    const [lang, country] = parts;
    return `${lang.toUpperCase()}-${country.toUpperCase()}`;
  }
  return normalized.toUpperCase();
}

export function getCleanUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return rawUrl.split('?')[0].split('#')[0];
  }
}

export function detectBrand(url) {
  const lower = url.toLowerCase();
  if (lower.includes('colgate')) return 'Colgate';
  if (lower.includes('hills')) return 'Hills';
  return 'allOtherBrands';
}

export function initPistolModule(container, sourceUrl) {
  if (window.location.hostname === ENV.JIRA_DOMAIN) {
    renderPistolJiraReceiverMode(container);
    return;
  }

  renderPistolStoreMode(container, sourceUrl);
}

// =========================================================================
// MODO 1: INSPECTOR EN TIENDA + CHECKLIST + COLA PARA JIRA
// =========================================================================
function renderPistolStoreMode(container, sourceUrl) {
  const clean = getCleanUrl(sourceUrl);
  const detectedBrand = detectBrand(sourceUrl);
  const detectedLocale = detectPageLocale(sourceUrl);
  const PISDESK_BASE = 'https://prod-pisdesk.colgate.com';
  const initialQueue = getPistolQueue();

  container.innerHTML = `
    <div class="pistol-form" style="font-size:12px;">
      <!-- Barra de autenticación IAP -->
      <div class="auth-bar" style="display:flex; justify-content:space-between; align-items:center; background:#141f33; border:1px solid #1e293b; border-radius:6px; padding:8px 10px; margin-bottom:10px;">
        <span style="font-size:11px; color:#94a3b8;">¿Sesión IAP expirada?</span>
        <button id="btn-login-pisdesk" type="button" style="background:#0284c7; color:#fff; border:none; border-radius:4px; padding:4px 8px; font-size:11px; font-weight:600; cursor:pointer;">
          🔑 Iniciar Sesión PISDesk
        </button>
      </div>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-bottom:8px;">
        <div>
          <label class="field-label">Marca Detectada:</label>
          <input type="text" class="field-input readonly-field" readonly value="${detectedBrand}" />
        </div>
        <div>
          <label class="field-label">Locale (Lang-Country):</label>
          <input type="text" id="pistol-locale-input" class="field-input" value="${detectedLocale}" />
        </div>
      </div>

      <label class="field-label">URL Limpia:</label>
      <input type="text" class="field-input readonly-field" readonly value="${clean}" />

      <div class="actions-group" style="margin-top:8px;">
        <button id="btn-fire-pisdesk" class="action-btn">🚀 Inspeccionar en Visor</button>
      </div>

      <div id="pistol-log" class="log-console" style="margin-top:8px;">Listo para cargar vista previa.</div>

      <!-- Visor Integrado -->
      <div id="frame-wrapper" class="frame-wrapper" style="display: none; margin-top:12px; border-top:1px solid #334155; padding-top:10px;">
        <div class="frame-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="font-weight:600; font-size:11px; color:#38bdf8;">🖥️ Vista Previa PISDesk</span>
          <button id="btn-refresh-frame" type="button" style="background:#1e293b; border:1px solid #334155; color:#94a3b8; border-radius:4px; padding:2px 8px; font-size:11px; cursor:pointer;" title="Recargar vista">🔄</button>
        </div>
        <iframe id="pisdesk-inline-frame" name="pisdesk_inline_frame" class="inline-frame" style="width:100%; height:340px; background:#fff; border:1px solid #334155; border-radius:6px; box-sizing:border-box;"></iframe>
      </div>

      <!-- Checklist de Auditoría Pistol -->
      <div style="background:#141f33; border:1px solid #334155; border-radius:6px; padding:10px; margin-top:12px;">
        <div style="color:#38bdf8; font-weight:600; margin-bottom:8px;">✅ Checklist de Tags (Marcar "No" si falta)</div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; padding:6px 8px; border-radius:4px;">
            <span style="color:#e2e8f0; font-weight:500;">¿Tiene Occ type?</span>
            <div style="display:flex; gap:8px; font-size:11px; color:#cbd5e1;">
              <label><input type="radio" name="chk_occtype" value="Si" checked /> Sí</label>
              <label style="color:#f87171; font-weight:600;"><input type="radio" name="chk_occtype" value="No" /> No</label>
              <label><input type="radio" name="chk_occtype" value="NA" /> NA</label>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; padding:6px 8px; border-radius:4px;">
            <span style="color:#e2e8f0; font-weight:500;">¿Tiene SEO Data?</span>
            <div style="display:flex; gap:8px; font-size:11px; color:#cbd5e1;">
              <label><input type="radio" name="chk_seodata" value="Si" checked /> Sí</label>
              <label style="color:#f87171; font-weight:600;"><input type="radio" name="chk_seodata" value="No" /> No</label>
              <label><input type="radio" name="chk_seodata" value="NA" /> NA</label>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; background:#0f172a; padding:6px 8px; border-radius:4px;">
            <span style="color:#e2e8f0; font-weight:500;">¿Tiene Hreflang?</span>
            <div style="display:flex; gap:8px; font-size:11px; color:#cbd5e1;">
              <label><input type="radio" name="chk_hreflang" value="Si" checked /> Sí</label>
              <label style="color:#f87171; font-weight:600;"><input type="radio" name="chk_hreflang" value="No" /> No</label>
              <label><input type="radio" name="chk_hreflang" value="NA" /> NA</label>
            </div>
          </div>
        </div>
      </div>

      <!-- Cola y Envío a Jira -->
      <div id="pistol-jira-box" style="display:${initialQueue.items.length > 0 ? 'block' : 'none'}; background:#0f172a; border:1px solid #38bdf8; border-radius:6px; padding:10px; margin-top:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="color:#38bdf8; font-weight:600;">🐞 Reporte Pistol (<span id="pistol-queue-count">${initialQueue.items.length}</span> URL)</span>
          <button id="btn-pistol-clear-queue" type="button" style="background:transparent; border:1px solid #475569; color:#94a3b8; border-radius:4px; padding:2px 6px; font-size:10px; cursor:pointer;">
            🗑️ Limpiar
          </button>
        </div>

        <label class="field-label">Ticket Principal (Parent Key):</label>
        <input type="text" id="pistol-parent-key" class="field-input" placeholder="Ej: BEX-47635" value="${escapeHtml(initialQueue.parentKey)}" style="margin-bottom:8px;" />

        <button id="btn-pistol-add-queue" type="button" class="action-btn" style="display:none; background:#0d9488; width:100%; margin-bottom:6px;">
          ➕ Agregar esta URL a la cola
        </button>

        <div id="pistol-queued-list" style="max-height:100px; overflow-y:auto; display:flex; flex-direction:column; gap:4px; margin-bottom:8px;"></div>

        <button id="btn-pistol-send-jira" type="button" class="action-btn" style="background:#0284c7; width:100%;" ${initialQueue.items.length === 0 ? 'disabled' : ''}>
          ↗ Enviar a Jira y Crear Bug(s)
        </button>
      </div>
    </div>
  `;

  const btnFire = container.querySelector('#btn-fire-pisdesk');
  const btnLogin = container.querySelector('#btn-login-pisdesk');
  const btnRefresh = container.querySelector('#btn-refresh-frame');
  const logBox = container.querySelector('#pistol-log');
  const frameWrapper = container.querySelector('#frame-wrapper');
  const inlineFrame = container.querySelector('#pisdesk-inline-frame');

  const pistolJiraBox = container.querySelector('#pistol-jira-box');
  const queueCountEl = container.querySelector('#pistol-queue-count');
  const queuedListEl = container.querySelector('#pistol-queued-list');
  const parentKeyInput = container.querySelector('#pistol-parent-key');
  const localeInput = container.querySelector('#pistol-locale-input');
  const btnAddQueue = container.querySelector('#btn-pistol-add-queue');
  const btnClearQueue = container.querySelector('#btn-pistol-clear-queue');
  const btnSendJira = container.querySelector('#btn-pistol-send-jira');

  function getChecklistState() {
    const occType = container.querySelector('input[name="chk_occtype"]:checked')?.value || 'Si';
    const seoData = container.querySelector('input[name="chk_seodata"]:checked')?.value || 'Si';
    const hreflang = container.querySelector('input[name="chk_hreflang"]:checked')?.value || 'Si';
    return { occType, seoData, hreflang };
  }

  function hasAnyMissingTag(state) {
    return state.occType === 'No' || state.seoData === 'No' || state.hreflang === 'No';
  }

  function refreshPistolQueueUI() {
    const queue = getPistolQueue();
    const state = getChecklistState();
    const hasCurrentIssue = hasAnyMissingTag(state);

    queueCountEl.textContent = queue.items.length;
    if (queue.parentKey && !parentKeyInput.value) {
      parentKeyInput.value = queue.parentKey;
    }

    pistolJiraBox.style.display = queue.items.length > 0 || hasCurrentIssue ? 'block' : 'none';
    btnAddQueue.style.display = hasCurrentIssue ? 'block' : 'none';

    const alreadyQueued = queue.items.some(i => i.url === clean);
    btnAddQueue.textContent = alreadyQueued
      ? '🔄 Actualizar hallazgos de esta URL en cola'
      : '➕ Agregar esta URL a la cola';

    btnSendJira.disabled = queue.items.length === 0;
    btnSendJira.textContent = queue.items.length > 0
      ? `↗ Enviar ${queue.items.length} URL(s) a Jira y Crear Bug(s)`
      : '↗ Enviar a Jira y Crear Bug(s)';

    queuedListEl.innerHTML = queue.items.map((item, idx) => {
      const missingLabels = [];
      if (item.occType === 'No') missingLabels.push('OccType');
      if (item.seoData === 'No') missingLabels.push('SEO Data');
      if (item.hreflang === 'No') missingLabels.push('Hreflang');

      return `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#1e293b; border:1px solid #334155; border-radius:4px; padding:4px 6px; font-size:10px; color:#e2e8f0;">
          <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:230px;" title="${escapeHtml(item.url)}">
            <strong>#${idx + 1}</strong> [${missingLabels.join(', ')}] - ${escapeHtml(new URL(item.url).pathname)}
          </div>
          <button type="button" data-pistol-remove="${idx}" style="background:transparent; border:none; color:#f87171; cursor:pointer; font-weight:700; padding:0 4px;">✕</button>
        </div>
      `;
    }).join('');

    queuedListEl.querySelectorAll('[data-pistol-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pistolRemove);
        const current = getPistolQueue();
        current.items.splice(idx, 1);
        savePistolQueue(current);
        refreshPistolQueueUI();
      });
    });
  }

  // Escuchar cambios en los radios del checklist
  container.querySelectorAll('input[type="radio"]').forEach(radio => {
    radio.addEventListener('change', refreshPistolQueueUI);
  });

  window.addEventListener('storage', (e) => {
    if (e.key === PISTOL_QUEUE_KEY) refreshPistolQueueUI();
  });

  parentKeyInput.addEventListener('input', () => {
    const queue = getPistolQueue();
    queue.parentKey = parentKeyInput.value.trim().toUpperCase();
    savePistolQueue(queue);
  });

  refreshPistolQueueUI();

  // Agregar URL actual con sus hallazgos a la cola
  btnAddQueue.addEventListener('click', () => {
    const state = getChecklistState();
    if (!hasAnyMissingTag(state)) return;

    const queue = getPistolQueue();
    const entry = {
      url: clean,
      locale: localeInput.value.trim(),
      occType: state.occType,
      seoData: state.seoData,
      hreflang: state.hreflang,
    };

    const existingIdx = queue.items.findIndex(i => i.url === clean);
    if (existingIdx >= 0) {
      queue.items[existingIdx] = entry;
    } else {
      queue.items.push(entry);
    }

    if (parentKeyInput.value.trim()) {
      queue.parentKey = parentKeyInput.value.trim().toUpperCase();
    }

    savePistolQueue(queue);
    btnAddQueue.textContent = '✅ Agregada a la cola';
    refreshPistolQueueUI();
  });

  btnClearQueue.addEventListener('click', () => {
    clearPistolQueue();
    refreshPistolQueueUI();
  });

  btnSendJira.addEventListener('click', () => {
    const parentKey = parentKeyInput.value.trim().toUpperCase();
    if (!parentKey) {
      alert('Ingresa el ID del ticket principal (ej. BEX-47635).');
      return;
    }

    const queue = getPistolQueue();
    if (queue.items.length === 0) {
      alert('Agrega al menos una URL con tags faltantes a la cola.');
      return;
    }

    const payload = {
      parentKey,
      locale: queue.items[0].locale || localeInput.value.trim(),
      audits: queue.items,
    };

    const encoded = encodeURIComponent(JSON.stringify(payload));
    clearPistolQueue();
    refreshPistolQueueUI();

    window.open(`https://${ENV.JIRA_DOMAIN}/browse/${parentKey}#bextool_pistol=${encoded}`, '_blank');
  });

  // Autenticación IAP con apertura y cierre automático
  btnLogin.addEventListener('click', () => {
    logBox.textContent = 'Iniciando autenticación en segundo plano...';
    const authWin = window.open(
      PISDESK_BASE,
      'PISDesk_Auth_Window',
      'width=500,height=550,menubar=no,toolbar=no,location=no,status=no'
    );

    if (!authWin) {
      logBox.textContent = '⚠️ Habilita las ventanas emergentes (popups) en tu navegador para continuar.';
      return;
    }

    let countdown = 3;
    const timer = setInterval(() => {
      logBox.textContent = `Autenticando sesión... cerrando en ${countdown}s`;
      countdown--;
      if (countdown < 0) {
        clearInterval(timer);
        if (!authWin.closed) authWin.close();
        logBox.textContent = '✅ Sesión IAP renovada. Ya puedes pulsar "🚀 Inspeccionar en Visor".';
      }
    }, 1000);
  });

  const sendInspectionRequest = () => {
    btnFire.disabled = true;
    logBox.textContent = 'Enviando petición a PISDesk...';
    frameWrapper.style.display = 'block';

    let targetEndpoint = '/inspectOtherCPBrand/preview';
    if (detectedBrand === 'Colgate') targetEndpoint = '/inspectColgate/preview';
    if (detectedBrand === 'Hills') targetEndpoint = '/inspectHills/preview';

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = `${PISDESK_BASE}${targetEndpoint}`;
    form.enctype = 'multipart/form-data';
    form.target = 'pisdesk_inline_frame';

    const inputUrl = document.createElement('input');
    inputUrl.type = 'hidden';
    inputUrl.name = 'url';
    inputUrl.value = clean;
    form.appendChild(inputUrl);

    const inputBrand = document.createElement('input');
    inputBrand.type = 'hidden';
    inputBrand.name = 'cpBrand';
    inputBrand.value = detectedBrand;
    form.appendChild(inputBrand);

    document.body.appendChild(form);
    form.submit();
    form.remove();

    inlineFrame.onload = () => {
      btnFire.disabled = false;
      logBox.innerHTML = '<span style="color: #38bdf8;">✅ Vista procesada en el visor.</span>';
    };
  };

  btnFire.addEventListener('click', sendInspectionRequest);
  btnRefresh.addEventListener('click', sendInspectionRequest);
}

// =========================================================================
// MODO 2: RECEPTOR EN JIRA (Crea ticket Metadata y/o Hreflang según checklist)
// =========================================================================
function renderPistolJiraReceiverMode(container) {
  const hash = window.location.hash;
  let pendingData = null;

  if (hash.startsWith('#bextool_pistol=')) {
    try {
      const rawJson = decodeURIComponent(hash.replace('#bextool_pistol=', ''));
      pendingData = JSON.parse(rawJson);
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {}
  }

  if (!pendingData) {
    container.innerHTML = `
      <div style="font-size:12px; background:#141f33; border:1px solid #334155; border-radius:6px; padding:12px;">
        <div style="color:#38bdf8; font-weight:600; margin-bottom:6px;">🟢 Modo Jira Pistol Activo</div>
        <p style="color:#cbd5e1; margin:0 0 8px 0;">
          No hay una auditoría de Pistol pendiente en esta URL.
        </p>
        <p style="color:#94a3b8; font-size:11px; margin:0;">
          1. Audita las URLs en la tienda y marca <strong>No</strong> en los tags faltantes.<br>
          2. Agrégalas a la cola y pulsa <strong>"↗ Enviar a Jira y Crear Bug(s)"</strong>.
        </p>
      </div>
    `;
    return;
  }

  const audits = pendingData.audits || [];

  // Separar hallazgos por tipo de ticket a generar
  const metadataAudits = audits.filter(a => a.occType === 'No' || a.seoData === 'No');
  const hreflangAudits = audits.filter(a => a.hreflang === 'No');

  const ticketsToCreateCount = (metadataAudits.length > 0 ? 1 : 0) + (hreflangAudits.length > 0 ? 1 : 0);

  const summaryPreview = [
    metadataAudits.length > 0
      ? `• Ticket 1 (Metadata - ${metadataAudits.length} URL): Occ type / SEO Data missing`
      : null,
    hreflangAudits.length > 0
      ? `• Ticket ${metadataAudits.length > 0 ? '2' : '1'} (Hreflang - ${hreflangAudits.length} URL): Hreflang tag missing`
      : null,
  ].filter(Boolean).join('\n');

  container.innerHTML = `
    <div style="font-size:12px;">
      <div style="background:#064e3b; border:1px solid #10b981; color:#a7f3d0; padding:8px 10px; border-radius:6px; margin-bottom:10px; font-size:11px;">
        ✅ Auditoría Pistol recibida: Se crearán <strong>${ticketsToCreateCount} ticket(s)</strong> vinculados.
      </div>

      <label class="field-label">Ticket Principal (Parent):</label>
      <input type="text" id="pistol-jira-parent" class="field-input readonly-field" readonly value="${escapeHtml(pendingData.parentKey)}" />

      <label class="field-label">Tickets a generar:</label>
      <textarea readonly class="field-input" style="height:75px; font-family:monospace; font-size:10px; resize:none;">${escapeHtml(summaryPreview)}</textarea>

      <button id="btn-pistol-confirm-jira" class="action-btn" style="background:#dc2626; width:100%; margin-top:8px;">
        🚀 Confirmar y Crear Bug(s) Linked
      </button>

      <div id="pistol-jira-log" class="log-console" style="margin-top:8px;">Listo para crear tickets en Jira.</div>
    </div>
  `;

  const btnConfirm = container.querySelector('#btn-pistol-confirm-jira');
  const logBox = container.querySelector('#pistol-jira-log');

  btnConfirm.addEventListener('click', async () => {
    btnConfirm.disabled = true;
    const parentKey = container.querySelector('#pistol-jira-parent').value.trim();

    try {
      logBox.textContent = `⏳ Leyendo campos de ${parentKey}...`;
      const parentDetails = await getParentIssueDetails(parentKey);

      const brand = parentDetails.brand || 'Unknown Brand';
      const langCountry = formatLanguageCountry(pendingData.locale);
      const calculatedDueDate = addBusinessDays(5);
      const cf14394Value = resolveCustomField14394(parentDetails.teamName, parentDetails.teamId);

      const createdLinks = [];

      // 1. Crear ticket de Search Metadata (Occ type y/o SEO Data)
      if (metadataAudits.length > 0) {
        logBox.textContent = '⏳ Creando Bug de Search Metadata (Occ type / SEO Data)...';

        const metaTitle = `Search Metadata: AEM & Pistol Tags | Tags missing (Issue) ${brand} ${langCountry}:`;
        const metaLines = metadataAudits.map((item, idx) => {
          const missing = [];
          if (item.occType === 'No') missing.push('Occ type');
          if (item.seoData === 'No') missing.push('SEO Data');
          return `${idx + 1}. Audited URL: ${item.url}\n   - Missing tags: ${missing.join(', ')} (Occ type: ${item.occType} | SEO Data: ${item.seoData})`;
        }).join('\n\n');

        const metaDescription =
          `The following audited URLs are missing required Search Metadata tags in Pistol/AEM:\n\n` +
          `${metaLines}`;

        const metaCustomFields = {
          ...PISTOL_ISSUE_TYPE_FIELD,
          ...PISTOL_CATEGORY_METADATA,
          ...(parentDetails.teamId && { customfield_10001: parentDetails.teamId }),
          ...(cf14394Value && { customfield_14394: cf14394Value }),
        };

        const metaBug = await createLinkedBug({
          parentDetails,
          bugSummary: metaTitle,
          descriptionText: metaDescription,
          linkType: ENV.JIRA_DEFAULT_LINK_TYPE,
          customFields: metaCustomFields,
          labels: [],
          dueDate: calculatedDueDate,
          assigneeAccountId: parentDetails.assigneeAccountId,
        });

        createdLinks.push(`<a href="/browse/${metaBug.key}" target="_blank" style="color:#38bdf8; font-weight:700;">${metaBug.key}</a> (Metadata)`);
      }

      // 2. Crear ticket de Hreflang
      if (hreflangAudits.length > 0) {
        logBox.textContent = '⏳ Creando Bug de Hreflang Tag...';

        const hreflangTitle = `Hreflang Tag | Tag missing (Issue) ${brand} ${langCountry}:`;
        const hreflangLines = hreflangAudits.map((item, idx) => {
          return `${idx + 1}. Audited URL: ${item.url}\n   - Missing tag: Hreflang (Status: ${item.hreflang})`;
        }).join('\n\n');

        const hreflangDescription =
          `The following audited URLs are missing the Hreflang tag:\n\n` +
          `${hreflangLines}`;

        const hreflangCustomFields = {
          ...PISTOL_ISSUE_TYPE_FIELD,
          ...PISTOL_CATEGORY_HREFLANG,
          ...(parentDetails.teamId && { customfield_10001: parentDetails.teamId }),
          ...(cf14394Value && { customfield_14394: cf14394Value }),
        };

        const hreflangBug = await createLinkedBug({
          parentDetails,
          bugSummary: hreflangTitle,
          descriptionText: hreflangDescription,
          linkType: ENV.JIRA_DEFAULT_LINK_TYPE,
          customFields: hreflangCustomFields,
          labels: [],
          dueDate: calculatedDueDate,
          assigneeAccountId: parentDetails.assigneeAccountId,
        });

        createdLinks.push(`<a href="/browse/${hreflangBug.key}" target="_blank" style="color:#38bdf8; font-weight:700;">${hreflangBug.key}</a> (Hreflang)`);
      }

      logBox.innerHTML = `✅ Bug(s) creados y vinculados:<br>${createdLinks.join('<br>')}`;
    } catch (err) {
      logBox.textContent = `❌ ${err.message}`;
      btnConfirm.disabled = false;
    }
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}