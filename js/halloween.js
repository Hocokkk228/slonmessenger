// Сохраняем реакции и разметку уже отправленных сообщений.
// ── общие градиенты (один раз на страницу) ──
(function _hwDefs(){
  if(document.getElementById('hwDefs'))return;
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.id='hwDefs';s.setAttribute('width','0');s.setAttribute('height','0');s.style.position='absolute';s.setAttribute('aria-hidden','true');
  s.innerHTML=`<defs>
    <radialGradient id="hwPump" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffc24a"/><stop offset=".55" stop-color="#ff8a1c"/><stop offset="1" stop-color="#c94e06"/></radialGradient>
    <radialGradient id="hwPumpRib" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#ffb13a"/><stop offset="1" stop-color="#e06a0c"/></radialGradient>
    <radialGradient id="hwGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9500" stop-opacity="0"/></radialGradient>
    <linearGradient id="hwFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset="1" stop-color="#ffb000"/></linearGradient>
    <linearGradient id="hwStem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8bc34a"/><stop offset="1" stop-color="#3e6b1f"/></linearGradient>
    <radialGradient id="hwGhost" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#eef0ff"/><stop offset="1" stop-color="#c9cdf2"/></radialGradient>
    <radialGradient id="hwBat" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="#6b4a8f"/><stop offset="1" stop-color="#2a1640"/></radialGradient>
    <linearGradient id="hwWing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2d69"/><stop offset="1" stop-color="#1d0e2e"/></linearGradient>
    <radialGradient id="hwSkull" cx=".42" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#ece4d4"/><stop offset="1" stop-color="#c4b79c"/></radialGradient>
    <radialGradient id="hwSpider" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#5a5a6e"/><stop offset="1" stop-color="#121218"/></radialGradient>
    <linearGradient id="hwHat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a4fd0"/><stop offset="1" stop-color="#3b1670"/></linearGradient>
    <linearGradient id="hwGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#ffcc33"/><stop offset="1" stop-color="#d48b00"/></linearGradient>
    <radialGradient id="hwPot" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#5b5b66"/><stop offset="1" stop-color="#14141a"/></radialGradient>
    <radialGradient id="hwBrew" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#d4ff7a"/><stop offset=".6" stop-color="#5fe03a"/><stop offset="1" stop-color="#1f8a2e"/></radialGradient>
    <linearGradient id="hwWax" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9dcc4"/><stop offset=".45" stop-color="#fff8ea"/><stop offset="1" stop-color="#cdbb98"/></linearGradient>
    <radialGradient id="hwFlame" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#ffe066"/><stop offset=".75" stop-color="#ff8a1c"/><stop offset="1" stop-color="#ff4d00" stop-opacity="0"/></radialGradient>
    <linearGradient id="hwCorn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset=".34" stop-color="#fffdf2"/><stop offset=".34" stop-color="#ffb21e"/><stop offset=".68" stop-color="#ffb21e"/><stop offset=".68" stop-color="#ff7b1c"/><stop offset="1" stop-color="#f25c05"/></linearGradient>
    <radialGradient id="hwCat" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#3e3e52"/><stop offset="1" stop-color="#0d0d14"/></radialGradient>
    <radialGradient id="hwCatEye" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fff59a"/><stop offset="1" stop-color="#ffb300"/></radialGradient>
    <radialGradient id="hwMoon" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#fffbe0"/><stop offset=".6" stop-color="#ffe9a3"/><stop offset="1" stop-color="#e6b85c"/></radialGradient>
    <radialGradient id="hwBlood" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#ff7a6b"/><stop offset=".6" stop-color="#d4241c"/><stop offset="1" stop-color="#6e0a0a"/></radialGradient>
    <linearGradient id="hwStone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a3a8b8"/><stop offset="1" stop-color="#4c5163"/></linearGradient>
    <radialGradient id="hwPotion" cx=".4" cy=".55" r=".6"><stop offset="0" stop-color="#ffb3ff"/><stop offset=".5" stop-color="#c03cff"/><stop offset="1" stop-color="#5a0d8f"/></radialGradient>
    <radialGradient id="hwEye" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".8" stop-color="#f3e9e9"/><stop offset="1" stop-color="#d9b9b9"/></radialGradient>
    <radialGradient id="hwSugar" cx=".42" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8e2f5"/></radialGradient>
  </defs>`;
  (document.body||document.documentElement).appendChild(s);
})();
const _hwSh='<ellipse cx="32" cy="60" rx="17" ry="2.6" fill="#000" opacity=".22"/>';   // тень под персонажем

// ── персонажи (64×64) ──
const HW_SPRITES={
  pumpkin:()=>`${_hwSh}<g class="hwp-body">
    <ellipse cx="18" cy="38" rx="13" ry="17" fill="url(#hwPumpRib)" stroke="#a8420a" stroke-width=".8"/>
    <ellipse cx="46" cy="38" rx="13" ry="17" fill="url(#hwPumpRib)" stroke="#a8420a" stroke-width=".8"/>
    <ellipse cx="32" cy="38" rx="16" ry="19" fill="url(#hwPump)" stroke="#a8420a" stroke-width=".9"/>
    <path d="M30 20c0-6 3-9 6-10l2 2c-3 1-4 4-4 8z" fill="url(#hwStem)" stroke="#2f4f16" stroke-width=".7"/>
    <path d="M36 14c4-3 9-2 11 1-4 0-7 1-9 3z" fill="#6fae3a"/>
    <g class="hwp-face"><path d="M20 32l6-5 3 7z M44 32l-6-5-3 7z" fill="url(#hwFace)"/>
      <path d="M20 42c4 6 20 6 24 0l-3 1-2 3-3-3-2 3-2-3-2 3-3-3-2 3-3-3z" fill="url(#hwFace)"/>
      <circle cx="32" cy="38" r="2" fill="url(#hwFace)"/></g>
    <path d="M22 24c3-3 8-4 12-3" stroke="#fff3c8" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/></g>`,
  ghost:()=>`${_hwSh}<g class="hwg-body">
    <path d="M14 34C14 18 22 9 32 9s18 9 18 25v20c-3 3-5-1-7 2s-4 2-6 0-4-3-6 0-4 3-6 0-4-3-6 0c-2 2-3-1-5 1z" fill="url(#hwGhost)" stroke="#a9aee0" stroke-width=".9"/>
    <path class="hwg-arm" d="M15 36c-6 1-8 6-6 9 2-3 4-4 7-4z" fill="url(#hwGhost)" stroke="#a9aee0" stroke-width=".8"/>
    <path class="hwg-arm2" d="M49 36c6 1 8 6 6 9-2-3-4-4-7-4z" fill="url(#hwGhost)" stroke="#a9aee0" stroke-width=".8"/>
    <g class="hwg-eyes"><ellipse cx="25.5" cy="29" rx="3.2" ry="4.3" fill="#1d2033"/><ellipse cx="38.5" cy="29" rx="3.2" ry="4.3" fill="#1d2033"/>
      <circle cx="26.5" cy="27.5" r="1.1" fill="#fff"/><circle cx="39.5" cy="27.5" r="1.1" fill="#fff"/></g>
    <ellipse cx="32" cy="38" rx="3" ry="3.6" fill="#3a1d33"/><ellipse cx="32" cy="39.3" rx="1.8" ry="1.5" fill="#ff7b93"/>
    <ellipse cx="20.5" cy="35" rx="3" ry="1.8" fill="#ffb3c6" opacity=".7"/><ellipse cx="43.5" cy="35" rx="3" ry="1.8" fill="#ffb3c6" opacity=".7"/>
    <path d="M21 17c3-4 8-5 11-5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/></g>`,
  bat:()=>`<g class="hwb-body">
    <path class="hwb-wl" d="M27 30C20 20 9 20 3 26c4 0 6 3 6 6 2-2 5-2 7 1 1-3 5-4 8-1z" fill="url(#hwWing)" stroke="#12081d" stroke-width=".8"/>
    <path class="hwb-wr" d="M37 30c7-10 18-10 24-4-4 0-6 3-6 6-2-2-5-2-7 1-1-3-5-4-8-1z" fill="url(#hwWing)" stroke="#12081d" stroke-width=".8"/>
    <path d="M24 22l2-9 5 7h2l5-7 2 9" fill="url(#hwBat)" stroke="#12081d" stroke-width=".8"/>
    <ellipse cx="32" cy="32" rx="10" ry="11" fill="url(#hwBat)" stroke="#12081d" stroke-width=".9"/>
    <ellipse cx="28" cy="29" rx="2.6" ry="3.2" fill="#ffd23f"/><ellipse cx="36" cy="29" rx="2.6" ry="3.2" fill="#ffd23f"/>
    <circle cx="28.5" cy="29.6" r="1.3" fill="#1a0b10"/><circle cx="36.5" cy="29.6" r="1.3" fill="#1a0b10"/>
    <path d="M29 35q3 2.4 6 0" stroke="#12081d" stroke-width="1" fill="none"/><path d="M30 35.6l.8 2 .8-1.8M33.6 35.6l.6 1.8.8-2" fill="#fff"/>
    <path d="M26 24c2-2 5-2.5 7-2" stroke="#9b7cc7" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/></g>`,
  skull:()=>`${_hwSh}<g class="hws-body">
    <path d="M13 30c0-12 9-20 19-20s19 8 19 20c0 7-3 11-6 13v6c0 2-2 3-4 3H23c-2 0-4-1-4-3v-6c-3-2-6-6-6-13z" fill="url(#hwSkull)" stroke="#9c8f74" stroke-width=".9"/>
    <g class="hws-eyes"><path d="M19 30c0-4 3-6 6-6s6 2 6 6-3 6-6 6-6-2-6-6z" fill="#2a1a2a"/><path d="M33 30c0-4 3-6 6-6s6 2 6 6-3 6-6 6-6-2-6-6z" fill="#2a1a2a"/>
      <circle class="hws-glow" cx="25" cy="30" r="2" fill="#7dfcff"/><circle class="hws-glow" cx="39" cy="30" r="2" fill="#7dfcff"/></g>
    <path d="M32 37l-2.6 4h5.2z" fill="#2a1a2a"/>
    <g class="hws-jaw"><path d="M23 45h18" stroke="#9c8f74" stroke-width=".8"/><path d="M26 44v6M30 44v7M34 44v7M38 44v6" stroke="#9c8f74" stroke-width=".9"/></g>
    <path d="M19 20c3-5 9-7 14-7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`,
  spider:()=>`<path class="hwsp-thread" d="M32 0v18" stroke="#c9cdf2" stroke-width=".8" opacity=".8"/><g class="hwsp-body">
    <g stroke="#14141a" stroke-width="2" fill="none" stroke-linecap="round" class="hwsp-legs">
      <path d="M24 34c-6-4-10-3-13 1M24 38c-6-1-10 1-12 5M25 42c-5 2-7 5-8 9M26 30c-5-6-9-6-12-4"/>
      <path d="M40 34c6-4 10-3 13 1M40 38c6-1 10 1 12 5M39 42c5 2 7 5 8 9M38 30c5-6 9-6 12-4"/></g>
    <ellipse cx="32" cy="40" rx="10" ry="11" fill="url(#hwSpider)"/>
    <circle cx="32" cy="27" r="7.5" fill="url(#hwSpider)"/>
    <ellipse cx="29" cy="26" rx="2.2" ry="2.8" fill="#fff"/><ellipse cx="35" cy="26" rx="2.2" ry="2.8" fill="#fff"/>
    <circle cx="29.4" cy="26.6" r="1.2" fill="#14141a"/><circle cx="35.4" cy="26.6" r="1.2" fill="#14141a"/>
    <path d="M29 31q3 2 6 0" stroke="#ff7b93" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <path d="M26 37c2-3 5-4 8-4" stroke="#8a8aa8" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".7"/></g>`,
  hat:()=>`${_hwSh}<g class="hwh-body">
    <ellipse cx="32" cy="50" rx="26" ry="7" fill="url(#hwHat)" stroke="#24094a" stroke-width=".9"/>
    <path d="M18 49C21 36 24 22 31 12c3-4 9-6 14-3-5 0-7 3-8 7l3 33z" fill="url(#hwHat)" stroke="#24094a" stroke-width=".9"/>
    <path d="M19.6 44c7 2.4 15 2.6 22 .4l.6 5.4c-8 2.4-16 2.2-24-.4z" fill="#ff8a1c" stroke="#a8420a" stroke-width=".6"/>
    <rect x="27" y="43.6" width="7" height="6.4" rx="1" fill="none" stroke="url(#hwGold)" stroke-width="1.8"/>
    <g class="hwh-stars"><path d="M24 30l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="#ffd23f"/><path d="M33 22l.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="#ffe680"/></g>
    <path d="M27 20c1-3 3-6 5-8" stroke="#c9a3ff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/></g>`,
  cauldron:()=>`${_hwSh}<g class="hwc-fire"><path d="M20 58c-2-5 2-7 3-10 1 3 3 4 3 7 1-2 3-3 3-6 2 3 4 5 3 9z" fill="#ff8a1c"/><path d="M33 58c-1-4 2-6 3-9 1 3 3 4 3 6 1-2 2-3 2-5 2 3 3 5 2 8z" fill="#ffb627"/></g>
    <g class="hwc-body"><ellipse cx="32" cy="27" rx="21" ry="6" fill="#2a2a33"/>
    <path d="M12 28c0 14 8 24 20 24s20-10 20-24z" fill="url(#hwPot)" stroke="#06060a" stroke-width=".9"/>
    <ellipse cx="32" cy="27" rx="18" ry="4.6" fill="url(#hwBrew)"/>
    <ellipse cx="32" cy="27" rx="22" ry="5.6" fill="none" stroke="#3a3a46" stroke-width="2.4"/>
    <path d="M17 34c1 6 5 11 10 13" stroke="#8a8a9a" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".6"/>
    <g class="hwc-bub"><circle cx="26" cy="22" r="3" fill="#a8ff6a" stroke="#3fa82e" stroke-width=".6"/><circle cx="37" cy="19" r="2.2" fill="#c8ff8a" stroke="#3fa82e" stroke-width=".6"/><circle cx="31" cy="14" r="1.6" fill="#d8ffa0"/></g></g>`,
  candle:()=>`${_hwSh}<g class="hwk-flame"><ellipse cx="32" cy="15" rx="9" ry="11" fill="url(#hwGlow)" opacity=".7"/>
    <path d="M32 6c4 5 5 8 5 11a5 5 0 0 1-10 0c0-3 1-6 5-11z" fill="url(#hwFlame)"/><path d="M32 12c2 2 2.4 4 2.4 5a2.4 2.4 0 0 1-4.8 0c0-1 .4-3 2.4-5z" fill="#fff"/></g>
    <path d="M32 21v4" stroke="#3a2a1a" stroke-width="1.2"/>
    <path d="M22 26h20v28c0 2-4 4-10 4s-10-2-10-4z" fill="url(#hwWax)" stroke="#b5a07a" stroke-width=".8"/>
    <path d="M22 26c0 3 2 2 2 5s2 3 2 0 1-4 3-4 1 6 3 6 1-4 3-5 2 1 2 3 2-2 2-5c1 1 3 0 3-2z" fill="#fffaf0" stroke="#d8c7a4" stroke-width=".5"/>
    <ellipse cx="32" cy="26" rx="10" ry="2.4" fill="#f5ebd6"/>
    <path d="M25 33v16" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
  candy:()=>`${_hwSh}<g class="hwcn-body"><path d="M32 6c6 0 18 32 17 42-1 6-9 8-17 8s-16-2-17-8C14 38 26 6 32 6z" fill="url(#hwCorn)" stroke="#c44a00" stroke-width=".9"/>
    <path d="M27 18c1-4 3-7 5-8" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".9"/>
    <ellipse cx="27" cy="39" rx="2" ry="2.6" fill="#3a1d10"/><ellipse cx="37" cy="39" rx="2" ry="2.6" fill="#3a1d10"/>
    <path d="M29 45q3 2.6 6 0" stroke="#3a1d10" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    <ellipse cx="23" cy="44" rx="2.4" ry="1.4" fill="#ff5a3c" opacity=".55"/><ellipse cx="41" cy="44" rx="2.4" ry="1.4" fill="#ff5a3c" opacity=".55"/></g>`,
  cat:()=>`${_hwSh}<g class="hwct-body">
    <path class="hwct-tail" d="M46 52c8-2 12-8 10-15-1-4-4-5-5-3 2 3 1 8-6 11z" fill="url(#hwCat)"/>
    <path d="M14 30L16 9l10 10h12l10-10 2 21c2 14-6 25-18 25S12 44 14 30z" fill="url(#hwCat)" stroke="#000" stroke-width=".8"/>
    <path d="M18 14l1 9 5-4zM46 14l-1 9-5-4z" fill="#7a3d5c"/>
    <g class="hwct-eyes"><ellipse cx="24.5" cy="33" rx="4.6" ry="5" fill="url(#hwCatEye)"/><ellipse cx="39.5" cy="33" rx="4.6" ry="5" fill="url(#hwCatEye)"/>
      <ellipse cx="24.5" cy="33" rx="1.2" ry="4.2" fill="#140a00"/><ellipse cx="39.5" cy="33" rx="1.2" ry="4.2" fill="#140a00"/>
      <circle cx="26" cy="31" r="1" fill="#fff"/><circle cx="41" cy="31" r="1" fill="#fff"/></g>
    <path d="M30 40l2 2 2-2z" fill="#ff8fb1"/><path d="M32 42v2m0 0c-1 2-3 2-4 1m4-1c1 2 3 2 4 1" stroke="#ff8fb1" stroke-width=".9" fill="none"/>
    <path d="M21 41l-9-1M21 43l-8 2M43 41l9-1M43 43l8 2" stroke="#9aa0b8" stroke-width=".6"/>
    <path d="M20 20c3-2 6-2 8-1" stroke="#6a6a88" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`,
  moon:()=>`<g class="hwm-body"><circle cx="32" cy="32" r="24" fill="url(#hwGlow)" opacity=".35"/><path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z" fill="url(#hwMoon)" stroke="#c99a3e" stroke-width=".8"/>
    <circle cx="26" cy="38" r="3" fill="#e8c77a" opacity=".6"/><circle cx="20" cy="26" r="2" fill="#e8c77a" opacity=".6"/><circle cx="30" cy="48" r="1.6" fill="#e8c77a" opacity=".6"/></g>`,
  tomb:()=>`${_hwSh}<g class="hwt-body"><path d="M16 56V26c0-10 7-16 16-16s16 6 16 16v30z" fill="url(#hwStone)" stroke="#2c303d" stroke-width=".9"/>
    <path d="M24 30h16M32 22v18" stroke="#2c303d" stroke-width="3" stroke-linecap="round" opacity=".55"/><text x="32" y="50" text-anchor="middle" font-size="8" font-weight="900" fill="#2c303d" opacity=".6" font-family="sans-serif">RIP</text>
    <path d="M10 57c4-4 6-2 8-5 2 3 4 1 6 4 2-3 4-2 6 0 2-3 4-2 6 1 2-3 4-3 6 0 2-2 4-2 7 0z" fill="#4caf50"/>
    <path d="M21 18c2-3 5-4 8-4" stroke="#e1e4ef" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></g>`,
  potion:()=>`${_hwSh}<g class="hwpt-body"><rect x="27" y="8" width="10" height="7" rx="2" fill="#a5743e" stroke="#5e3e1a" stroke-width=".8"/>
    <path d="M28 15h8v8c8 3 14 10 14 18 0 10-8 16-18 16S14 51 14 41c0-8 6-15 14-18z" fill="rgba(220,235,255,.35)" stroke="#8fa2c9" stroke-width="1"/>
    <path d="M16 40c5 2 27 2 32 0 1 8-6 15-16 15s-17-7-16-15z" fill="url(#hwPotion)"/>
    <g class="hwpt-bub"><circle cx="26" cy="46" r="2" fill="#ffd6ff" opacity=".9"/><circle cx="36" cy="44" r="1.4" fill="#ffd6ff" opacity=".9"/><circle cx="31" cy="50" r="1.1" fill="#fff"/></g>
    <path d="M21 32c2-4 5-6 8-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/></g>`,
  eye:()=>`${_hwSh}<g class="hwe-body"><circle cx="32" cy="32" r="20" fill="url(#hwEye)" stroke="#b08585" stroke-width=".8"/>
    <path d="M14 30c4 0 6 2 8 1M50 36c-4-1-6 1-8 0M30 13c0 4 2 5 1 8" stroke="#e05b5b" stroke-width=".8" fill="none"/>
    <g class="hwe-iris"><circle cx="32" cy="33" r="9" fill="#4ecb71"/><circle cx="32" cy="33" r="9" fill="none" stroke="#1d6b36" stroke-width="1"/><circle cx="32" cy="33" r="4.4" fill="#0d1a10"/><circle cx="29.6" cy="30.4" r="2" fill="#fff"/></g>
    <path d="M20 22c3-4 8-6 12-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`,
  sugar:()=>`${_hwSh}<g class="hwsg-body"><path d="M13 30c0-12 9-20 19-20s19 8 19 20c0 7-3 11-6 13v6c0 2-2 3-4 3H23c-2 0-4-1-4-3v-6c-3-2-6-6-6-13z" fill="url(#hwSugar)" stroke="#a69cc4" stroke-width=".9"/>
    <circle cx="25" cy="30" r="6" fill="#ff5fa2"/><circle cx="39" cy="30" r="6" fill="#4fc3ff"/><circle cx="25" cy="30" r="3" fill="#2a1a2a"/><circle cx="39" cy="30" r="3" fill="#2a1a2a"/>
    <g fill="#ffd23f"><circle cx="25" cy="22" r="1.2"/><circle cx="39" cy="22" r="1.2"/><circle cx="32" cy="18" r="1.4"/></g>
    <path d="M28 16c1-2 3-2 4 0 1-2 3-2 4 0" stroke="#ff5fa2" stroke-width="1.2" fill="none"/>
    <path d="M30 36c0 2 4 2 4 0-1 2-3 2-4 0z" fill="#8a4fd0"/><path d="M23 45h18M26 44v5M30 44v6M34 44v6M38 44v5" stroke="#a69cc4" stroke-width=".9"/>
    <path d="M17 38c2 1 4 0 4-2M47 38c-2 1-4 0-4-2" stroke="#7bd96b" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`,
};
const hwSprite=(id,cls)=>`<svg class="hws ${cls||''} hw-${id}" viewBox="0 0 64 64" aria-hidden="true">${(HW_SPRITES[id]||(()=>''))()}</svg>`;

// ════════ 1. Пак эмодзи (для сообщений, реакций и эмодзи-статуса у ника) ════════
const HW_EMOJI=[
  ['pumpkin','Тыква','тыква фонарь pumpkin хеллоуин'],['ghost','Призрак','призрак привидение ghost бу'],['bat','Летучая мышь','летучая мышь bat'],
  ['skull','Черепушка','череп skull'],['spider','Паучок','паук spider'],['hat','Ведьмина шляпа','ведьма шляпа witch'],
  ['cauldron','Котёл','котёл зелье cauldron'],['candle','Свеча','свеча candle'],['candy','Конфетка','конфета candy'],
  ['cat','Чёрный кот','кот кошка cat'],['potion','Зелье','зелье potion'],['eye','Глаз','глаз eye'],['sugar','Сахарный череп','сахарный череп calavera'],
];

(function _hwInstall(){
  // эмодзи: реакции, эмодзи-статус, панель эмодзи в сообщениях (метка «:h-id:»)
  if(typeof RX_CUSTOM!=='undefined'){
    for(const [id,label,kw] of HW_EMOJI)RX_CUSTOM['h:'+id]={label,kw:kw+' хеллоуин halloween',hw:id};
    const HW_RX=HW_EMOJI.map(e=>'h:'+e[0]);
    const r0=rxHtml;rxHtml=function(e){const c=RX_CUSTOM[e];if(c&&c.hw)return `<span class="cx-hw">${hwSprite(c.hw,'hw-anim')}</span>`;return r0.apply(this,arguments);};
    const sec=()=>`<div class="rx-sec" data-s="halloween"><div class="rx-sec-h">🎃 Хеллоуин</div><div class="rx-grid">${HW_RX.map(e=>`<button class="rx-i" data-e="${esc(e)}">${rxHtml(e)}</button>`).join('')}</div></div>`;
    const tab=`<button class="rx-tab" data-s="halloween" title="Хеллоуин">${rxHtml('h:pumpkin')}</button>`;
    const addTo=h=>String(h).replace('<span class="rx-tab-ind">',tab+'<span class="rx-tab-ind">').replace('<div class="rx-secs">','<div class="rx-secs">'+sec());
    if(typeof _rxFullHtml==='function'){const f=_rxFullHtml;_rxFullHtml=function(){return addTo(f.apply(this,arguments));};}
    if(typeof _rxFullHtmlStatus==='function'){const f=_rxFullHtmlStatus;_rxFullHtmlStatus=function(){return addTo(f.apply(this,arguments));};}
    const TOK=/:h-([a-z]+):/g;
    const l0=linkify;linkify=function(text){
      const out=l0.apply(this,arguments);
      if(!text||text.indexOf(':h-')<0)return out;
      const only=/^\s*(:(?:h|e)-[a-z0-9_]+:\s*){1,3}$/.test(text);
      const h=out.replace(TOK,(m,id)=>RX_CUSTOM['h:'+id]?rxHtml('h:'+id):m);
      return only&&!out.includes('el-big')?`<span class="el-big">${h}</span>`:h;
    };
    const u0=updatePreview;updatePreview=function(id,txt,ts){return u0.call(this,id,typeof txt==='string'?txt.replace(TOK,'🎃'):txt,ts);};
    const t0=_toggleEmojiPanel;_toggleEmojiPanel=function(e){
      const p=$('emojiPanel');const first=p&&!p.dataset.ready;
      const r=t0.apply(this,arguments);
      if(first&&p&&!p.querySelector('.ep-hw')){
        const btns=HW_EMOJI.map(x=>`<button class="ep-el" title="${esc(x[1])}" onclick="_insertEmoji(':h-${x[0]}:')">${rxHtml('h:'+x[0])}</button>`).join('');
        p.insertAdjacentHTML('afterbegin',`<div class="ep-sec">🎃 Хеллоуин</div><div class="ep-els ep-hw">${btns}</div>`);
      }
      return r;
    };
  }
})();
