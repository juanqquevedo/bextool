(function(){var e={JIRA_DOMAIN:`cp9.atlassian.net`,JIRA_DEFAULT_LINK_TYPE:`Belongs`};function t(){if(window.location.hostname!==e.JIRA_DOMAIN)throw Error(`La API de Jira solo puede ejecutarse desde ${e.JIRA_DOMAIN}.`);return`https://${e.JIRA_DOMAIN}/rest/api/3`}function n(){return{Accept:`application/json`,"Content-Type":`application/json`,"X-Atlassian-Token":`no-check`}}function r(e){if(!e)return``;if(typeof e==`string`||typeof e==`number`)return String(e).trim();if(Array.isArray(e))return e.map(e=>r(e)).filter(Boolean).join(`, `);if(typeof e==`object`){let t=e.value||e.name||e.label||``,n=e.child?r(e.child):``;return n?`${t} - ${n}`:String(t).trim()}return``}function i(e){return e?Array.isArray(e)&&e.length>0?e[0]?.accountId||null:e.accountId||null:null}function a(e){return e?typeof e==`string`?{id:e,name:e}:typeof e==`object`?{id:e.id||void 0,name:(e.name||e.title||e.value||``).trim()}:null:null}async function o(e){let o=e.trim().toUpperCase(),s=await fetch(`${t()}/issue/${o}`,{method:`GET`,headers:n(),credentials:`include`});if(!s.ok){let e=await s.text();throw Error(`Error al leer ${o} (${s.status}): ${e}`)}let c=await s.json(),l=c.fields,u=r(l.customfield_11770);u||console.warn(`[BEX Tool] customfield_11770 vacío o con estructura inesperada:`,l.customfield_11770);let d=a(l.customfield_10001);return{key:c.key,projectKey:l.project?.key,summary:l.summary||``,brand:u,teamId:d?.id,teamName:d?.name||``,assigneeAccountId:i(l.customfield_11777),components:(l.components||[]).map(e=>({name:e.name})),priority:l.priority?{name:l.priority.name}:void 0}}async function s({parentDetails:r,bugSummary:i,descriptionText:a,linkType:o=e.JIRA_DEFAULT_LINK_TYPE,customFields:s={},labels:c=[],dueDate:l=void 0,assigneeAccountId:u=void 0}){let d={type:`doc`,version:1,content:[{type:`paragraph`,content:[{type:`text`,text:a}]}]},f={fields:{project:{key:r.projectKey},issuetype:{name:`Bug`},summary:i,description:d,components:r.components,...r.priority&&{priority:r.priority},...c.length>0&&{labels:c},...l&&{duedate:l},...u&&{assignee:{accountId:u}},...s}},p=await fetch(`${t()}/issue`,{method:`POST`,headers:n(),credentials:`include`,body:JSON.stringify(f)});if(!p.ok){let e=await p.json().catch(()=>({}));throw Error(`No se pudo crear el Bug (${p.status}): ${JSON.stringify(e)}`)}let m=await p.json(),h=await fetch(`${t()}/issueLink`,{method:`POST`,headers:n(),credentials:`include`,body:JSON.stringify({type:{name:o},inwardIssue:{key:m.key},outwardIssue:{key:r.key}})});if(!h.ok){let e=await h.text();throw Error(`Bug creado (${m.key}), pero falló el vínculo: ${e}`)}return m}var c=/^[a-z]{2}[-_][a-z]{2}$/i,l=`bextool_dam_audit_queue`,u={customfield_13292:{id:`16803`},customfield_13293:{id:`16844`},customfield_14327:{id:`17881`}},d={"BEX - LATAM Web":{id:`18102`},"BEX EUROPE Web":{id:`18096`},"BEX NA + Others WEB":{id:`18098`},"BEX Hills team":{id:`18101`}},f={uk:`en-gb`,pe:`es-pe`,fr:`fr-fr`,mx:`es-mx`,br:`pt-br`,co:`es-co`,cl:`es-cl`,de:`de-de`,it:`it-it`,es:`es-es`,ar:`es-ar`};function p(){try{let e=localStorage.getItem(l);return e?JSON.parse(e):{parentKey:``,items:[]}}catch{return{parentKey:``,items:[]}}}function m(e){localStorage.setItem(l,JSON.stringify(e))}function h(){localStorage.removeItem(l)}function g(e,t){if(!e&&!t)return;let n=(e||``).toLowerCase().trim();for(let[e,r]of Object.entries(d))if(e.toLowerCase().trim()===n||e===t)return r;console.warn(`[BEX Tool] Sin mapeo en customfield_14394 para el Team: "${e}" (${t})`)}function _(e){let t=new Date,n=0;for(;n<e;){t.setDate(t.getDate()+1);let e=t.getDay();e!==0&&e!==6&&n++}return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,`0`)}-${String(t.getDate()).padStart(2,`0`)}`}function v(e){try{let t=new URL(e),n=t.pathname.toLowerCase().split(`/`).filter(Boolean);for(let e of n)if(c.test(e))return e.replace(`_`,`-`);let r=document.documentElement.lang;if(r&&c.test(r.trim()))return r.trim().toLowerCase().replace(`_`,`-`);let i=t.hostname.toLowerCase().split(`.`),a=i[i.length-1];if(f[a])return f[a]}catch{}return`en-us`}function y(e){let t=(e||``).trim().replace(`_`,`-`),n=t.split(`-`);if(n.length===2){let[e,t]=n;return`${e.toUpperCase()}-${t.toUpperCase()}`}return t.toUpperCase()}function b(e){let t=(e||``).toLowerCase();return t.includes(`hillspet`)||t.includes(`hills`)?`Hill's`:t.includes(`colgate`)?`Colgate`:t.includes(`elmex`)?`Elmex`:t.includes(`meridol`)?`Meridol`:t.includes(`sanex`)?`Sanex`:t.includes(`palmolive`)?`Palmolive`:`Unknown Brand`}function x(){let e=new Set;window.performance&&window.performance.getEntriesByType&&window.performance.getEntriesByType(`resource`).forEach(t=>{t.name&&t.name.includes(`/dam/`)&&e.add(t.name)}),document.querySelectorAll(`img[src], source[srcset], link[href], script[src]`).forEach(t=>{let n=t.src||t.href||t.getAttribute(`srcset`);n&&n.includes(`/dam/`)&&n.split(`,`).forEach(t=>{let n=t.trim().split(` `)[0];n.includes(`/dam/`)&&e.add(n)})});let t=[];return e.forEach(e=>{try{let n=new URL(e,window.location.origin),r=n.pathname.match(/\/dam\/([^?#]+)/);if(r&&r[1]){let e=r[1].split(`/`).filter(Boolean).filter(e=>!e.includes(`.`)).map(e=>e.toLowerCase());t.push({fullUrl:n.href,pathname:n.pathname,folders:e})}}catch{}}),t}function S(e,t){let n=t.toLowerCase().replace(`_`,`-`),r=n.split(`-`),i=new Set,a=new Set,o=[];return e.forEach(e=>{e.folders.forEach(t=>{let s=t.replace(`_`,`-`);if(c.test(s)){i.add(t);let a=s.split(`-`);s===n||r.length>1&&a[1]===r[1]||r.includes(a[1])||o.some(n=>n.pathname===e.pathname&&n.folder===t)||o.push({folder:t,pathname:e.pathname,fullUrl:e.fullUrl})}else a.add(t)})}),{expected:n,localesFound:Array.from(i),invalidEntries:o,globalOrNeutral:Array.from(a)}}function C(t){window.location.hostname===e.JIRA_DOMAIN?T(t):w(t)}function w(t){let n=v(window.location.href),r=p();t.innerHTML=`
    <div class="folders-module" style="font-size:12px;">
      <div style="margin-bottom:12px;">
        <label class="field-label">Locale / Región esperada de la página:</label>
        <input type="text" id="expected-locale-input" class="field-input" value="${n}" />
        <small style="color:#94a3b8; font-size:11px;">Carpetas globales (global, icons, homepage) se aprueban automáticamente.</small>
      </div>

      <button id="btn-scan-folders" class="action-btn">🔍 Validar Carpetas de content/dam</button>

      <!-- Panel de Cola Multi-Pestaña (Visible si hay URLs acumuladas o errores detectados) -->
      <div id="jira-queue-box" style="display:${r.items.length>0?`block`:`none`}; background:#0f172a; border:1px solid #38bdf8; border-radius:6px; padding:10px; margin-top:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="color:#38bdf8; font-weight:600;">📋 Cola para Jira (<span id="queue-count">${r.items.length}</span> URL(s))</span>
          <button id="btn-clear-queue" type="button" style="background:transparent; border:1px solid #475569; color:#94a3b8; border-radius:4px; padding:2px 6px; font-size:10px; cursor:pointer;">
            🗑️ Limpiar cola
          </button>
        </div>

        <label class="field-label">Ticket Principal (Parent Key):</label>
        <input type="text" id="parent-issue-key" class="field-input" placeholder="Ej: BEX-47635" value="${E(r.parentKey)}" style="margin-bottom:8px;" />

        <!-- Botón para encolar la pestaña actual (aparece al detectar errores en esta página) -->
        <button id="btn-add-to-queue" type="button" class="action-btn" style="display:none; background:#0d9488; width:100%; margin-bottom:6px;">
          ➕ Agregar esta pestaña a la cola
        </button>

        <!-- Lista de URLs ya encoladas -->
        <div id="queued-urls-list" style="max-height:110px; overflow-y:auto; display:flex; flex-direction:column; gap:4px; margin-bottom:8px;"></div>

        <button id="btn-send-to-jira" type="button" class="action-btn" style="background:#0284c7; width:100%;" ${r.items.length===0?`disabled`:``}>
          ↗ Enviar Cola a Jira y Crear Bug Linked
        </button>
        <div style="margin-top:6px; font-size:10px; color:#94a3b8;">
          Puedes auditar varias pestañas de este sitio y agregarlas antes de enviar a Jira.
        </div>
      </div>

      <div id="folders-result" style="margin-top:14px; display:none;">
        <div id="folder-status-banner" style="padding:10px; border-radius:6px; font-weight:600; margin-bottom:12px;"></div>

        <div id="invalid-paths-box" style="display:none; background:#1e1b24; border:1px solid #ef4444; border-radius:6px; padding:10px; margin-bottom:10px;">
          <div style="color:#f87171; font-weight:600; margin-bottom:8px;">🚨 Rutas exactas con región incorrecta en esta pestaña:</div>
          <div id="invalid-paths-list" style="max-height:180px; overflow-y:auto; display:flex; flex-direction:column; gap:6px;"></div>
        </div>

        <div style="background:#1e293b; border:1px solid #334155; border-radius:6px; padding:10px; margin-bottom:10px;">
          <div style="color:#38bdf8; font-weight:600; margin-bottom:6px;">Carpetas Regionales Detectadas:</div>
          <div id="locales-detected-list" style="color:#cbd5e1; font-family:monospace;"></div>
        </div>

        <div style="background:#141f33; border:1px solid #1e293b; border-radius:6px; padding:10px;">
          <div style="color:#94a3b8; font-weight:600; margin-bottom:6px;">Carpetas Neutras/Globales Ignoradas:</div>
          <div id="neutral-detected-list" style="color:#64748b; font-size:11px; max-height:90px; overflow-y:auto; font-family:monospace;"></div>
        </div>
      </div>
    </div>
  `;let i=t.querySelector(`#btn-scan-folders`),a=t.querySelector(`#expected-locale-input`),o=t.querySelector(`#folders-result`),s=t.querySelector(`#folder-status-banner`),c=t.querySelector(`#invalid-paths-box`),u=t.querySelector(`#invalid-paths-list`),d=t.querySelector(`#locales-detected-list`),f=t.querySelector(`#neutral-detected-list`),g=t.querySelector(`#jira-queue-box`),_=t.querySelector(`#queue-count`),y=t.querySelector(`#queued-urls-list`),b=t.querySelector(`#parent-issue-key`),C=t.querySelector(`#btn-add-to-queue`),w=t.querySelector(`#btn-clear-queue`),T=t.querySelector(`#btn-send-to-jira`),D=null;function O(){let e=p();_.textContent=e.items.length,e.parentKey&&!b.value&&(b.value=e.parentKey),e.items.length>0||D&&D.invalidEntries.length>0?g.style.display=`block`:g.style.display=`none`,T.disabled=e.items.length===0,T.textContent=e.items.length>0?`↗ Enviar ${e.items.length} URL(s) a Jira y Crear Bug`:`↗ Enviar Cola a Jira y Crear Bug Linked`,y.innerHTML=e.items.map((e,t)=>`
      <div style="display:flex; justify-content:space-between; align-items:center; background:#1e293b; border:1px solid #334155; border-radius:4px; padding:4px 6px; font-size:10px; color:#e2e8f0;">
        <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:230px;" title="${E(e.url)}">
          <strong>#${t+1}</strong> (${e.invalidPaths.length} err) - ${E(new URL(e.url).pathname)}
        </div>
        <button type="button" data-remove-idx="${t}" style="background:transparent; border:none; color:#f87171; cursor:pointer; font-weight:700; padding:0 4px;" title="Quitar de la cola">✕</button>
      </div>
    `).join(``),y.querySelectorAll(`[data-remove-idx]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.removeIdx),n=p();n.items.splice(t,1),m(n),O()})})}window.addEventListener(`storage`,e=>{e.key===l&&O()}),b.addEventListener(`input`,()=>{let e=p();e.parentKey=b.value.trim().toUpperCase(),m(e)}),O(),i.addEventListener(`click`,()=>{if(i.disabled=!0,D=S(x(),a.value.trim()),o.style.display=`block`,D.invalidEntries.length>0){s.style.background=`#450a0a`,s.style.color=`#fca5a5`,s.style.border=`1px solid #ef4444`,s.textContent=`❌ Se encontraron ${D.invalidEntries.length} recurso(s) en carpetas de otra región.`,c.style.display=`block`,g.style.display=`block`,C.style.display=`block`;let e=p().items.some(e=>e.url===window.location.href);C.textContent=e?`🔄 Actualizar esta pestaña en la cola`:`➕ Agregar esta pestaña a la cola`,u.innerHTML=D.invalidEntries.map(e=>`
          <div style="background:#0f172a; border:1px solid #334155; border-radius:4px; padding:6px 8px; font-family:monospace; font-size:11px; word-break:break-all; color:#e2e8f0;">
            <div style="margin-bottom:4px;">${E(e.pathname).replace(RegExp(`(${e.folder})`,`gi`),`<span style="background:#991b1b; color:#fff; padding:1px 4px; border-radius:3px; font-weight:700;">$1</span>`)}</div>
            <a href="${e.fullUrl}" target="_blank" style="color:#38bdf8; text-decoration:none; font-size:10px;">↗ Abrir asset en nueva pestaña</a>
          </div>
        `).join(``)}else s.style.background=`#064e3b`,s.style.color=`#6ee7b7`,s.style.border=`1px solid #10b981`,s.textContent=`✅ Correcto: Ninguna carpeta pertenece a una región o idioma ajeno.`,c.style.display=`none`,u.innerHTML=``,C.style.display=`none`;let e=new Set(D.invalidEntries.map(e=>e.folder));d.innerHTML=D.localesFound.length>0?D.localesFound.map(t=>`<span style="display:inline-block; margin:2px 6px 2px 0; padding:2px 6px; border-radius:4px; background:${e.has(t)?`#7f1d1d`:`#065f46`}; color:#fff;">${t}</span>`).join(``):`<em>No se detectaron carpetas con patrón regional (todo es global).</em>`,f.textContent=D.globalOrNeutral.join(`, `)||`Ninguna`,i.disabled=!1}),C.addEventListener(`click`,()=>{if(!D||D.invalidEntries.length===0)return;let e=p(),t=window.location.href,n={url:t,locale:a.value.trim(),invalidPaths:D.invalidEntries.map(e=>e.pathname)},r=e.items.findIndex(e=>e.url===t);r>=0?e.items[r]=n:e.items.push(n),b.value.trim()&&(e.parentKey=b.value.trim().toUpperCase()),m(e),C.textContent=`✅ Pestaña agregada a la cola`,O()}),w.addEventListener(`click`,()=>{h(),O()}),T.addEventListener(`click`,()=>{let t=b.value.trim().toUpperCase();if(!t){alert(`Ingresa el ID del ticket principal (ej. BEX-47635).`);return}let n=p();if(n.items.length===0){alert(`Agrega al menos una pestaña con errores a la cola antes de enviar.`);return}let r={parentKey:t,locale:n.items[0].locale||a.value.trim(),audits:n.items},i=encodeURIComponent(JSON.stringify(r));h(),O(),window.open(`https://${e.JIRA_DOMAIN}/browse/${t}#bextool_bug=${i}`,`_blank`)})}function T(t){let n=window.location.hash,r=null;if(n.startsWith(`#bextool_bug=`))try{let e=decodeURIComponent(n.replace(`#bextool_bug=`,``));r=JSON.parse(e),history.replaceState(null,``,window.location.pathname+window.location.search)}catch{}if(!r){let e=window.location.pathname.match(/\/browse\/([A-Z]+-\d+)/i),n=e?e[1].toUpperCase():``;t.innerHTML=`
      <div style="font-size:12px; background:#141f33; border:1px solid #334155; border-radius:6px; padding:12px;">
        <div style="color:#38bdf8; font-weight:600; margin-bottom:6px;">🟢 Modo Jira Activo</div>
        <p style="color:#cbd5e1; margin:0 0 8px 0;">
          No hay una cola de auditoría DAM pendiente en esta URL.
        </p>
        <p style="color:#94a3b8; font-size:11px; margin:0;">
          1. Audita una o varias pestañas en la tienda y agrégalas a la cola.<br>
          2. Pulsa <strong>"↗ Enviar Cola a Jira y Crear Bug"</strong>.<br>
          3. Cuando abra esta pestaña, vuelve a pulsar el marcador <strong>BEX Tool</strong>.
        </p>
        ${n?`<div style="margin-top:10px; font-size:11px; color:#6ee7b7;">Ticket actual detectado: <strong>${n}</strong></div>`:``}
      </div>
    `;return}let i=r.audits||[{url:r.auditedUrl,locale:r.locale,invalidPaths:r.invalidPaths||[]}],a=i.reduce((e,t)=>e+t.invalidPaths.length,0),c=i.map((e,t)=>`[${t+1}] ${e.url}\n${e.invalidPaths.map(e=>`   • ${e}`).join(`
`)}`).join(`

`);t.innerHTML=`
    <div style="font-size:12px;">
      <div style="background:#064e3b; border:1px solid #10b981; color:#a7f3d0; padding:8px 10px; border-radius:6px; margin-bottom:10px; font-size:11px;">
        ✅ Cola recibida: <strong>${i.length} URL(s)</strong> auditadas (${a} assets fuera de región).
      </div>

      <label class="field-label">Ticket Principal (Parent):</label>
      <input type="text" id="jira-parent-key" class="field-input readonly-field" readonly value="${E(r.parentKey)}" />

      <label class="field-label">Detalle por URL auditada:</label>
      <textarea readonly class="field-input" style="height:120px; font-family:monospace; font-size:10px; resize:vertical;">${E(c)}</textarea>

      <button id="btn-confirm-create-bug" class="action-btn" style="background:#dc2626; width:100%; margin-top:8px;">
        🚀 Confirmar y Crear Bug Linked
      </button>

      <div id="jira-exec-log" class="log-console" style="margin-top:8px;">Listo para crear ticket en Jira.</div>
    </div>
  `;let l=t.querySelector(`#btn-confirm-create-bug`),d=t.querySelector(`#jira-exec-log`);l.addEventListener(`click`,async()=>{l.disabled=!0;let n=t.querySelector(`#jira-parent-key`).value.trim();try{d.textContent=`⏳ Leyendo campos de ${n}...`;let t=await o(n),a=i[0]?.url||``,c=`Asset Storage: DAM Folder Structure | Non local asset (Reco) ${t.brand||b(a)} ${y(r.locale)}`,l=_(5),f=`Assets were detected under /content/dam/ whose regional folders do not match the expected page locale:\n\n${i.map((e,t)=>{let n=e.invalidPaths.map(e=>`- ${e}`).join(`
`);return`${t+1}. Audited URL: ${e.url} (Expected locale: ${e.locale})\n${n}`}).join(`

`)}`,p=g(t.teamName,t.teamId),m={...u,...t.teamId&&{customfield_10001:t.teamId},...p&&{customfield_14394:p}};d.textContent=`⏳ Creando Bug y vinculando al ticket principal...`;let h=await s({parentDetails:t,bugSummary:c,descriptionText:f,linkType:e.JIRA_DEFAULT_LINK_TYPE,customFields:m,labels:[],dueDate:l,assigneeAccountId:t.assigneeAccountId});d.innerHTML=`✅ Bug creado y vinculado: <a href="/browse/${h.key}" target="_blank" style="color:#38bdf8; font-weight:700;">${h.key}</a>`}catch(e){d.textContent=`❌ ${e.message}`,l.disabled=!1}})}function E(e){return String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}var D=`bextool_pistol_audit_queue`,O={customfield_13293:{id:`16845`},customfield_14327:{id:`17879`}},k={customfield_13292:{id:`16829`}},A={customfield_13292:{id:`16831`}},j={"BEX - LATAM Web":{id:`18102`},"BEX EUROPE Web":{id:`18096`},"BEX NA + Others WEB":{id:`18098`},"BEX Hills team":{id:`18101`}};function M(){try{let e=localStorage.getItem(D);return e?JSON.parse(e):{parentKey:``,items:[]}}catch{return{parentKey:``,items:[]}}}function N(e){localStorage.setItem(D,JSON.stringify(e))}function P(){localStorage.removeItem(D)}function F(e,t){if(!e&&!t)return;let n=(e||``).toLowerCase().trim();for(let[e,r]of Object.entries(j))if(e.toLowerCase().trim()===n||e===t)return r}function I(e){let t=new Date,n=0;for(;n<e;){t.setDate(t.getDate()+1);let e=t.getDay();e!==0&&e!==6&&n++}return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,`0`)}-${String(t.getDate()).padStart(2,`0`)}`}function L(e){let t=(e||``).trim().replace(`_`,`-`),n=t.split(`-`);if(n.length===2){let[e,t]=n;return`${e.toUpperCase()}-${t.toUpperCase()}`}return t.toUpperCase()}function R(e){try{let t=new URL(e);return`${t.origin}${t.pathname}`}catch{return e.split(`?`)[0].split(`#`)[0]}}function z(e){let t=e.toLowerCase();return t.includes(`colgate`)?`Colgate`:t.includes(`hills`)?`Hills`:`allOtherBrands`}function B(t,n){window.location.hostname===e.JIRA_DOMAIN?H(t):V(t,n)}function V(t,n){let r=R(n),i=z(n),a=v(n),o=`https://prod-pisdesk.colgate.com`,s=M();t.innerHTML=`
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
          <input type="text" class="field-input readonly-field" readonly value="${i}" />
        </div>
        <div>
          <label class="field-label">Locale (Lang-Country):</label>
          <input type="text" id="pistol-locale-input" class="field-input" value="${a}" />
        </div>
      </div>

      <label class="field-label">URL Limpia:</label>
      <input type="text" class="field-input readonly-field" readonly value="${r}" />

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
      <div id="pistol-jira-box" style="display:${s.items.length>0?`block`:`none`}; background:#0f172a; border:1px solid #38bdf8; border-radius:6px; padding:10px; margin-top:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span style="color:#38bdf8; font-weight:600;">🐞 Reporte Pistol (<span id="pistol-queue-count">${s.items.length}</span> URL)</span>
          <button id="btn-pistol-clear-queue" type="button" style="background:transparent; border:1px solid #475569; color:#94a3b8; border-radius:4px; padding:2px 6px; font-size:10px; cursor:pointer;">
            🗑️ Limpiar
          </button>
        </div>

        <label class="field-label">Ticket Principal (Parent Key):</label>
        <input type="text" id="pistol-parent-key" class="field-input" placeholder="Ej: BEX-47635" value="${U(s.parentKey)}" style="margin-bottom:8px;" />

        <button id="btn-pistol-add-queue" type="button" class="action-btn" style="display:none; background:#0d9488; width:100%; margin-bottom:6px;">
          ➕ Agregar esta URL a la cola
        </button>

        <div id="pistol-queued-list" style="max-height:100px; overflow-y:auto; display:flex; flex-direction:column; gap:4px; margin-bottom:8px;"></div>

        <button id="btn-pistol-send-jira" type="button" class="action-btn" style="background:#0284c7; width:100%;" ${s.items.length===0?`disabled`:``}>
          ↗ Enviar a Jira y Crear Bug(s)
        </button>
      </div>
    </div>
  `;let c=t.querySelector(`#btn-fire-pisdesk`),l=t.querySelector(`#btn-login-pisdesk`),u=t.querySelector(`#btn-refresh-frame`),d=t.querySelector(`#pistol-log`),f=t.querySelector(`#frame-wrapper`),p=t.querySelector(`#pisdesk-inline-frame`),m=t.querySelector(`#pistol-jira-box`),h=t.querySelector(`#pistol-queue-count`),g=t.querySelector(`#pistol-queued-list`),_=t.querySelector(`#pistol-parent-key`),y=t.querySelector(`#pistol-locale-input`),b=t.querySelector(`#btn-pistol-add-queue`),x=t.querySelector(`#btn-pistol-clear-queue`),S=t.querySelector(`#btn-pistol-send-jira`);function C(){return{occType:t.querySelector(`input[name="chk_occtype"]:checked`)?.value||`Si`,seoData:t.querySelector(`input[name="chk_seodata"]:checked`)?.value||`Si`,hreflang:t.querySelector(`input[name="chk_hreflang"]:checked`)?.value||`Si`}}function w(e){return e.occType===`No`||e.seoData===`No`||e.hreflang===`No`}function T(){let e=M(),t=w(C());h.textContent=e.items.length,e.parentKey&&!_.value&&(_.value=e.parentKey),m.style.display=e.items.length>0||t?`block`:`none`,b.style.display=t?`block`:`none`;let n=e.items.some(e=>e.url===r);b.textContent=n?`🔄 Actualizar hallazgos de esta URL en cola`:`➕ Agregar esta URL a la cola`,S.disabled=e.items.length===0,S.textContent=e.items.length>0?`↗ Enviar ${e.items.length} URL(s) a Jira y Crear Bug(s)`:`↗ Enviar a Jira y Crear Bug(s)`,g.innerHTML=e.items.map((e,t)=>{let n=[];return e.occType===`No`&&n.push(`OccType`),e.seoData===`No`&&n.push(`SEO Data`),e.hreflang===`No`&&n.push(`Hreflang`),`
        <div style="display:flex; justify-content:space-between; align-items:center; background:#1e293b; border:1px solid #334155; border-radius:4px; padding:4px 6px; font-size:10px; color:#e2e8f0;">
          <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:230px;" title="${U(e.url)}">
            <strong>#${t+1}</strong> [${n.join(`, `)}] - ${U(new URL(e.url).pathname)}
          </div>
          <button type="button" data-pistol-remove="${t}" style="background:transparent; border:none; color:#f87171; cursor:pointer; font-weight:700; padding:0 4px;">✕</button>
        </div>
      `}).join(``),g.querySelectorAll(`[data-pistol-remove]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=Number(e.dataset.pistolRemove),n=M();n.items.splice(t,1),N(n),T()})})}t.querySelectorAll(`input[type="radio"]`).forEach(e=>{e.addEventListener(`change`,T)}),window.addEventListener(`storage`,e=>{e.key===D&&T()}),_.addEventListener(`input`,()=>{let e=M();e.parentKey=_.value.trim().toUpperCase(),N(e)}),T(),b.addEventListener(`click`,()=>{let e=C();if(!w(e))return;let t=M(),n={url:r,locale:y.value.trim(),occType:e.occType,seoData:e.seoData,hreflang:e.hreflang},i=t.items.findIndex(e=>e.url===r);i>=0?t.items[i]=n:t.items.push(n),_.value.trim()&&(t.parentKey=_.value.trim().toUpperCase()),N(t),b.textContent=`✅ Agregada a la cola`,T()}),x.addEventListener(`click`,()=>{P(),T()}),S.addEventListener(`click`,()=>{let t=_.value.trim().toUpperCase();if(!t){alert(`Ingresa el ID del ticket principal (ej. BEX-47635).`);return}let n=M();if(n.items.length===0){alert(`Agrega al menos una URL con tags faltantes a la cola.`);return}let r={parentKey:t,locale:n.items[0].locale||y.value.trim(),audits:n.items},i=encodeURIComponent(JSON.stringify(r));P(),T(),window.open(`https://${e.JIRA_DOMAIN}/browse/${t}#bextool_pistol=${i}`,`_blank`)}),l.addEventListener(`click`,()=>{d.textContent=`Iniciando autenticación en segundo plano...`;let e=window.open(o,`PISDesk_Auth_Window`,`width=500,height=550,menubar=no,toolbar=no,location=no,status=no`);if(!e){d.textContent=`⚠️ Habilita las ventanas emergentes (popups) en tu navegador para continuar.`;return}let t=3,n=setInterval(()=>{d.textContent=`Autenticando sesión... cerrando en ${t}s`,t--,t<0&&(clearInterval(n),e.closed||e.close(),d.textContent=`✅ Sesión IAP renovada. Ya puedes pulsar "🚀 Inspeccionar en Visor".`)},1e3)});let E=()=>{c.disabled=!0,d.textContent=`Enviando petición a PISDesk...`,f.style.display=`block`;let e=`/inspectOtherCPBrand/preview`;i===`Colgate`&&(e=`/inspectColgate/preview`),i===`Hills`&&(e=`/inspectHills/preview`);let t=document.createElement(`form`);t.method=`POST`,t.action=`${o}${e}`,t.enctype=`multipart/form-data`,t.target=`pisdesk_inline_frame`;let n=document.createElement(`input`);n.type=`hidden`,n.name=`url`,n.value=r,t.appendChild(n);let a=document.createElement(`input`);a.type=`hidden`,a.name=`cpBrand`,a.value=i,t.appendChild(a),document.body.appendChild(t),t.submit(),t.remove(),p.onload=()=>{c.disabled=!1,d.innerHTML=`<span style="color: #38bdf8;">✅ Vista procesada en el visor.</span>`}};c.addEventListener(`click`,E),u.addEventListener(`click`,E)}function H(t){let n=window.location.hash,r=null;if(n.startsWith(`#bextool_pistol=`))try{let e=decodeURIComponent(n.replace(`#bextool_pistol=`,``));r=JSON.parse(e),history.replaceState(null,``,window.location.pathname+window.location.search)}catch{}if(!r){t.innerHTML=`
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
    `;return}let i=r.audits||[],a=i.filter(e=>e.occType===`No`||e.seoData===`No`),c=i.filter(e=>e.hreflang===`No`),l=+(a.length>0)+ +(c.length>0),u=[a.length>0?`• Ticket 1 (Metadata - ${a.length} URL): Occ type / SEO Data missing`:null,c.length>0?`• Ticket ${a.length>0?`2`:`1`} (Hreflang - ${c.length} URL): Hreflang tag missing`:null].filter(Boolean).join(`
`);t.innerHTML=`
    <div style="font-size:12px;">
      <div style="background:#064e3b; border:1px solid #10b981; color:#a7f3d0; padding:8px 10px; border-radius:6px; margin-bottom:10px; font-size:11px;">
        ✅ Auditoría Pistol recibida: Se crearán <strong>${l} ticket(s)</strong> vinculados.
      </div>

      <label class="field-label">Ticket Principal (Parent):</label>
      <input type="text" id="pistol-jira-parent" class="field-input readonly-field" readonly value="${U(r.parentKey)}" />

      <label class="field-label">Tickets a generar:</label>
      <textarea readonly class="field-input" style="height:75px; font-family:monospace; font-size:10px; resize:none;">${U(u)}</textarea>

      <button id="btn-pistol-confirm-jira" class="action-btn" style="background:#dc2626; width:100%; margin-top:8px;">
        🚀 Confirmar y Crear Bug(s) Linked
      </button>

      <div id="pistol-jira-log" class="log-console" style="margin-top:8px;">Listo para crear tickets en Jira.</div>
    </div>
  `;let d=t.querySelector(`#btn-pistol-confirm-jira`),f=t.querySelector(`#pistol-jira-log`);d.addEventListener(`click`,async()=>{d.disabled=!0;let n=t.querySelector(`#pistol-jira-parent`).value.trim();try{f.textContent=`⏳ Leyendo campos de ${n}...`;let t=await o(n),i=t.brand||`Unknown Brand`,l=L(r.locale),u=I(5),d=F(t.teamName,t.teamId),p=[];if(a.length>0){f.textContent=`⏳ Creando Bug de Search Metadata (Occ type / SEO Data)...`;let n=`Search Metadata: AEM & Pistol Tags | Tags missing (Issue) ${i} ${l}:`,r=`The following audited URLs are missing required Search Metadata tags in Pistol/AEM:\n\n${a.map((e,t)=>{let n=[];return e.occType===`No`&&n.push(`Occ type`),e.seoData===`No`&&n.push(`SEO Data`),`${t+1}. Audited URL: ${e.url}\n   - Missing tags: ${n.join(`, `)} (Occ type: ${e.occType} | SEO Data: ${e.seoData})`}).join(`

`)}`,o={...O,...k,...t.teamId&&{customfield_10001:t.teamId},...d&&{customfield_14394:d}},c=await s({parentDetails:t,bugSummary:n,descriptionText:r,linkType:e.JIRA_DEFAULT_LINK_TYPE,customFields:o,labels:[],dueDate:u,assigneeAccountId:t.assigneeAccountId});p.push(`<a href="/browse/${c.key}" target="_blank" style="color:#38bdf8; font-weight:700;">${c.key}</a> (Metadata)`)}if(c.length>0){f.textContent=`⏳ Creando Bug de Hreflang Tag...`;let n=`Hreflang Tag | Tag missing (Issue) ${i} ${l}:`,r=`The following audited URLs are missing the Hreflang tag:\n\n${c.map((e,t)=>`${t+1}. Audited URL: ${e.url}\n   - Missing tag: Hreflang (Status: ${e.hreflang})`).join(`

`)}`,a={...O,...A,...t.teamId&&{customfield_10001:t.teamId},...d&&{customfield_14394:d}},o=await s({parentDetails:t,bugSummary:n,descriptionText:r,linkType:e.JIRA_DEFAULT_LINK_TYPE,customFields:a,labels:[],dueDate:u,assigneeAccountId:t.assigneeAccountId});p.push(`<a href="/browse/${o.key}" target="_blank" style="color:#38bdf8; font-weight:700;">${o.key}</a> (Hreflang)`)}f.innerHTML=`✅ Bug(s) creados y vinculados:<br>${p.join(`<br>`)}`}catch(e){f.textContent=`❌ ${e.message}`,d.disabled=!1}})}function U(e){return String(e).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}(function(){let e=`__qa_command_center_host__`,t=document.getElementById(e);if(t){t.remove();return}let n=document.createElement(`div`);n.id=e,document.body.appendChild(n);let r=n.attachShadow({mode:`open`}),i=document.createElement(`style`);i.textContent=`:host{all:initial;z-index:2147483647}.tool-window{color:#f1f5f9;z-index:2147483647;background:#0f172a;border:1px solid #334155;border-radius:10px;flex-direction:column;width:540px;max-height:calc(100vh - 40px);font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;font-size:13px;display:flex;position:fixed;top:20px;right:20px;overflow:hidden;box-shadow:0 20px 30px -10px #000000b3,0 0 15px #0006}.tool-header{-webkit-user-select:none;user-select:none;background:#1e293b;border-bottom:1px solid #334155;justify-content:space-between;align-items:center;padding:12px 16px;display:flex}.tool-title{color:#38bdf8;font-size:13px;font-weight:700}.tool-close-btn{color:#94a3b8;cursor:pointer;background:0 0;border:none;padding:0 4px;font-size:16px;line-height:1}.tool-close-btn:hover{color:#ef4444}.tool-tabs{background:#1e293b;border-bottom:1px solid #334155;display:flex}.tab-btn{color:#94a3b8;cursor:pointer;background:0 0;border:none;border-bottom:2px solid #0000;flex:1;padding:9px 0;font-size:12px;font-weight:600;transition:all .2s}.tab-btn:hover{color:#f8fafc}.tab-btn.active{color:#38bdf8;background:#0f172a;border-bottom-color:#38bdf8}.tool-body{max-height:calc(100vh - 120px);padding:16px;overflow-y:auto}.tab-content{display:none}.tab-content.active{display:block}.field-label{color:#94a3b8;margin-top:10px;margin-bottom:4px;font-size:11px;font-weight:600;display:block}.field-label:first-child{margin-top:0}.field-input{box-sizing:border-box;color:#fff;background:#1e293b;border:1px solid #334155;border-radius:6px;width:100%;padding:7px 10px;font-size:12px}.readonly-field{cursor:default;color:#94a3b8!important;background:#141f33!important;border-color:#1e293b!important}.actions-group{margin-top:14px}.action-btn{color:#fff;cursor:pointer;background:#0284c7;border:none;border-radius:6px;width:100%;padding:9px;font-weight:600;transition:background .2s}.action-btn:hover{background:#0369a1}.action-btn:disabled{cursor:not-allowed;background:#475569}.log-console{color:#34d399;word-break:break-all;background:#020617;border:1px solid #1e293b;border-radius:6px;min-height:24px;margin-top:10px;padding:8px 10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px}.frame-wrapper{border-top:1px solid #334155;margin-top:14px;padding-top:12px}.frame-header{justify-content:space-between;align-items:center;margin-bottom:8px;display:flex}.frame-title{color:#38bdf8;font-size:11px;font-weight:600}.frame-badge{color:#94a3b8;background:#1e293b;border:1px solid #334155;border-radius:4px;padding:2px 6px;font-size:10px}.inline-frame{box-sizing:border-box;background:#fff;border:1px solid #334155;border-radius:6px;width:100%;height:420px}.placeholder-text{color:#64748b;text-align:center;padding:40px 0}.auth-bar{background:#141f33;border:1px solid #1e293b;border-radius:6px;justify-content:space-between;align-items:center;margin-bottom:12px;padding:8px 10px;display:flex}.auth-status-text{color:#94a3b8;font-size:11px}.auth-btn{color:#f8fafc;cursor:pointer;white-space:nowrap;background:#334155;border:1px solid #475569;border-radius:4px;padding:4px 8px;font-size:11px;font-weight:600;transition:all .2s}.auth-btn:hover{color:#fff;background:#0284c7;border-color:#38bdf8}.mini-btn{color:#94a3b8;cursor:pointer;background:0 0;border:1px solid #334155;border-radius:4px;padding:2px 6px;font-size:11px}.mini-btn:hover{color:#38bdf8;background:#1e293b}`,r.appendChild(i);let a=document.createElement(`div`);a.className=`tool-window`,a.innerHTML=`
    <div class="tool-header">
      <div class="tool-title">⚡ BEX Tool</div>
      <button class="tool-close-btn" id="btn-close-widget" title="Cerrar panel">✕</button>
    </div>
    <div class="tool-tabs">
      <button class="tab-btn active" data-tab="pistol">Pistol</button>
      <button class="tab-btn" data-tab="modulo2">Assets Folders</button>
    </div>
    <div class="tool-body">
      <div class="tab-content active" id="view-pistol"></div>
      <div class="tab-content" id="view-modulo2"></div>
    </div>
  `,r.appendChild(a),r.getElementById(`btn-close-widget`).addEventListener(`click`,()=>{n.remove()});let o=r.querySelectorAll(`.tab-btn`),s=r.querySelectorAll(`.tab-content`);o.forEach(e=>{e.addEventListener(`click`,()=>{o.forEach(e=>e.classList.remove(`active`)),s.forEach(e=>e.classList.remove(`active`)),e.classList.add(`active`);let t=r.getElementById(`view-${e.dataset.tab}`);t&&t.classList.add(`active`)})});let c=window.location.href,l=window.location.hash;B(r.getElementById(`view-pistol`),c),C(r.getElementById(`view-modulo2`)),l.startsWith(`#bextool_pistol=`)?r.querySelector(`[data-tab="pistol"]`)?.click():l.startsWith(`#bextool_bug=`)&&r.querySelector(`[data-tab="modulo2"]`)?.click()})()})();