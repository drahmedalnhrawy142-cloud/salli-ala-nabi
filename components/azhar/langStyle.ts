// تنسيقات قسم اللغات — بنفس ألوان الرواق الذهبية
export const LNG_STYLE = `
        .lng { display: grid; gap: 10px; }
        .lng-lead { padding: 12px 14px; border-radius: 16px; border: 1px solid rgba(232,194,90,.35); background: linear-gradient(150deg, rgba(232,194,90,.14), rgba(232,194,90,.04)); display: grid; gap: 6px; }
        .lng-lead b { color: #f1d77a; font-size: 15px; }
        .lng-lead p { margin: 0; font-size: 13px; line-height: 1.9; color: #f7ebc1; opacity: .92; }
        .lng-rules { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 8px; margin-top: 2px; }
        .lng-rule { padding: 9px 10px; border-radius: 13px; border: 1px solid rgba(232,194,90,.22); background: rgba(0,0,0,.22); display: grid; gap: 2px; }
        .lng-rule i { font-style: normal; font-size: 11px; color: #e8c25a; opacity: .9; }
        .lng-rule b { font-size: 13px; color: #f1d77a; }
        .lng-rule span { font-size: 11.5px; line-height: 1.7; opacity: .78; }
        .lng-tip { margin: 0; padding: 9px 12px; border-radius: 13px; border-right: 3px solid #e8c25a; background: rgba(232,194,90,.09); font-size: 12.5px; line-height: 1.85; color: #f7ebc1; }
        .lng-warn { margin: 0; padding: 9px 12px; border-radius: 13px; border-right: 3px solid #d9836a; background: rgba(217,131,106,.1); font-size: 12.5px; line-height: 1.85; color: #f7e2da; }
        .lng-chips { display: flex; gap: 6px; flex-wrap: wrap; }
        .lng-chip { padding: 6px 11px; border-radius: 999px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.07); font-size: 12px; color: #f7ebc1; }
        .lng-chip.on { border-color: rgba(232,194,90,.75); background: rgba(232,194,90,.2); color: #ffe9a8; font-weight: 700; }
        .lng-chip em { font-style: normal; opacity: .6; font-size: 11px; }
        .lng-next { margin: 0; padding: 0; list-style: none; display: grid; gap: 5px; }
        .lng-next li { font-size: 12.5px; line-height: 1.8; color: #e8dcc0; opacity: .82; padding-right: 12px; position: relative; }
        .lng-next li::before { content: "○"; position: absolute; right: 0; color: #e8c25a; opacity: .8; }
        .lng-sec { padding: 11px 13px; border-radius: 15px; border: 1px solid rgba(232,194,90,.22); background: rgba(232,194,90,.05); display: grid; gap: 7px; }
        .lng-sec h3 { margin: 0; font-size: 14.5px; color: #f1d77a; display: flex; gap: 7px; align-items: baseline; }
        .lng-sec h3 i { font-style: normal; font-size: 11px; color: #d9c48b; opacity: .75; }
        .lng-sec p { margin: 0; font-size: 13px; line-height: 1.95; color: #f7ebc1; }
        .lng-sec ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }
        .lng-sec ul li { font-size: 12.8px; line-height: 1.9; color: #f0e7d0; padding-right: 15px; position: relative; }
        .lng-sec ul li::before { content: "◆"; position: absolute; right: 0; top: 1px; font-size: 8px; color: #e8c25a; }
        .lng-sec b, .lng-k { color: #ffe08a; }
        .lng-steps { display: grid; gap: 6px; }
        .lng-step { display: grid; grid-template-columns: 22px 1fr; gap: 8px; align-items: start; }
        .lng-step i { font-style: normal; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 11.5px; color: #211a0c; background: linear-gradient(160deg,#f1d77a,#d0a83f); font-weight: 700; }
        .lng-step div { display: grid; gap: 1px; }
        .lng-step b { font-size: 13px; color: #ffe08a; }
        .lng-step span { font-size: 12px; line-height: 1.8; opacity: .8; }
        .lng-bar { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 2px 0 4px; }
        .lng-btn { padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.1); color: #f1d77a; font-family: inherit; font-size: 12.5px; cursor: pointer; }
        .lng-btn.on { border-color: rgba(232,194,90,.8); background: rgba(232,194,90,.26); color: #fff0bf; font-weight: 700; }
        .lng-btn:disabled { opacity: .45; }
        .lng-done { padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(120,200,120,.45); background: rgba(120,200,120,.12); color: #c8f0c8; font-family: inherit; font-size: 13px; }
        .lng-line { padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(232,194,90,.2); background: rgba(232,194,90,.05); display: grid; gap: 5px; }
        .lng-line.me { border-color: rgba(166,138,255,.35); background: rgba(166,138,255,.08); }
        .lng-who { font-size: 11.5px; color: #d9c48b; opacity: .9; }
        .lng-en { direction: ltr; text-align: left; font-size: 15px; line-height: 1.6; color: #fff6dd; font-family: Georgia, "Times New Roman", serif; display: flex; gap: 8px; align-items: center; justify-content: space-between; }
        .lng-spk { flex: none; width: 30px; height: 30px; border-radius: 50%; border: 1px solid rgba(232,194,90,.45); background: rgba(232,194,90,.12); color: #f1d77a; font-size: 13px; cursor: pointer; display: grid; place-items: center; }
        .lng-ar { font-size: 12.8px; line-height: 1.85; color: #f0e7d0; opacity: .95; }
        .lng-say { font-size: 11.5px; color: #b9e0c8; opacity: .85; }
        .lng-hide { border: 1px dashed rgba(232,194,90,.4); background: none; color: #d9c48b; font-family: inherit; font-size: 12px; padding: 7px 10px; border-radius: 11px; text-align: right; }
        .lng-chunk { display: grid; gap: 2px; padding: 9px 11px; border-radius: 13px; border: 1px solid rgba(232,194,90,.22); background: rgba(0,0,0,.2); }
        .lng-chunk b { direction: ltr; text-align: left; font-family: Georgia, serif; font-size: 14px; color: #fff6dd; font-weight: 400; }
        .lng-chunk span { font-size: 12px; color: #f7ebc1; opacity: .9; }
        .lng-chunk em { font-style: normal; font-size: 11.5px; opacity: .65; }
        .lng-q { padding: 11px 13px; border-radius: 15px; border: 1px solid rgba(232,194,90,.25); background: rgba(232,194,90,.05); display: grid; gap: 7px; }
        .lng-q p { margin: 0; font-size: 13px; line-height: 1.85; color: #ffe08a; }
        .lng-opt { display: block; width: 100%; text-align: left; direction: ltr; padding: 8px 11px; border-radius: 11px; border: 1px solid rgba(232,194,90,.25); background: rgba(0,0,0,.25); color: #f7ebc1; font-family: Georgia, serif; font-size: 13.5px; cursor: pointer; }
        .lng-opt.good { border-color: rgba(120,200,120,.7); background: rgba(120,200,120,.16); color: #d8ffd8; }
        .lng-opt.bad { border-color: rgba(217,131,106,.7); background: rgba(217,131,106,.16); color: #ffe0d6; }
        .lng-why { font-size: 12px; line-height: 1.85; color: #d7f0d7; opacity: .95; }
        .lng-meta { display: flex; gap: 6px; flex-wrap: wrap; font-size: 11.5px; color: #d9c48b; }
        .lng-meta span { padding: 4px 9px; border-radius: 999px; background: rgba(232,194,90,.08); border: 1px solid rgba(232,194,90,.18); }
`;
