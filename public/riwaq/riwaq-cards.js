(function () {
  var tables = document.querySelectorAll('table.tbl');
  Array.prototype.forEach.call(tables, function (t) {
    if (t.querySelector('[rowspan],[colspan]')) return; /* جداول مدموجة تفضل جدول */
    /* لو فيه خانة فاضية، الجدول ده قوائم جنب بعض مش سجلات — الكروت هتخترع علاقات مش موجودة */
    var empties = Array.prototype.some.call(t.querySelectorAll('td'), function (c) {
      return (c.textContent || '').replace(/\u00a0/g, ' ').trim() === '';
    });
    if (empties) return;
    var thead = t.querySelector('thead');
    var headRow = null;
    if (thead) { var hrs = thead.querySelectorAll('tr'); if (hrs.length) headRow = hrs[hrs.length - 1]; }
    var tbody = t.querySelector('tbody');
    var rows = tbody ? Array.prototype.slice.call(tbody.querySelectorAll('tr'))
                     : Array.prototype.slice.call(t.querySelectorAll('tr')).filter(function (r) { return r !== headRow; });
    if (!headRow && rows.length && rows[0].children.length &&
        Array.prototype.every.call(rows[0].children, function (c) { return c.tagName === 'TH'; })) {
      headRow = rows.shift();
    }
    if (!headRow || !rows.length) return;
    var heads = Array.prototype.map.call(headRow.children, function (c) {
      return (c.textContent || '').replace(/\s+/g, ' ').trim();
    });
    rows.forEach(function (r) {
      if (r.parentNode && r.parentNode.tagName === 'THEAD') return;
      Array.prototype.forEach.call(r.children, function (c, i) {
        if (c.tagName !== 'TD') return;
        var lbl = heads[i] || '';
        if (i > 0 && lbl) c.setAttribute('data-l', lbl);
        if (!(c.firstElementChild && c.firstElementChild.classList && c.firstElementChild.classList.contains('cv'))) {
          var s = document.createElement('span');
          s.className = 'cv';
          while (c.firstChild) s.appendChild(c.firstChild);
          c.appendChild(s);
        }
      });
    });
    t.classList.add('cards');
    var w = t.parentNode;
    while (w && w !== document.body && !(w.classList && w.classList.contains('tblwrap'))) w = w.parentNode;
    if (w && w.classList && w.classList.contains('tblwrap')) w.classList.add('cards-wrap');
  });
})();
