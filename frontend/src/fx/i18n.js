/**
 * i18n.js - ENGLISH / BAHASA MELAYU SWITCHER
 *
 * Dictionary of English text -> Bahasa Melayu. It watches the page and swaps known texts.
 * To translate a new sentence: add it to the dictionary D. Choice is saved under key iqc-lang.
 */
/* English / Bahasa Melayu text switcher (watches the page and swaps known texts). */
(function () {
  'use strict';
  var KEY = 'iqc-lang';
  var D = {
    /* approvals, formats */
    'Approvals': 'Kelulusan', 'Needs my action': 'Perlu tindakan saya', 'Waiting for verification': 'Menunggu pengesahan', 'Waiting for approval': 'Menunggu kelulusan',
    'Being inspected': 'Sedang diperiksa', 'Approved': 'Diluluskan', 'Returned': 'Dikembalikan', 'Inspected': 'Diperiksa', 'Verified': 'Disahkan',
    'Submit for verification': 'Hantar untuk pengesahan', 'Verify and sign': 'Sahkan dan tandatangan', 'Approve and sign': 'Luluskan dan tandatangan',
    'Return to inspector': 'Kembalikan kepada pemeriksa', 'Send back': 'Hantar balik', 'Checksheet format': 'Format lembaran semakan',
    'Child part': 'Bahagian anak', 'Backing material': 'Bahan sokongan', 'Fiber': 'Gentian',
    /* breadcrumb trail, users, password */
    'Back': 'Kembali', 'Users': 'Pengguna', 'Receiving': 'Penerimaan', 'Checksheet': 'Lembaran semakan', 'Page not found': 'Halaman tidak dijumpai',
    'Incoming inspection': 'Pemeriksaan masuk', 'All inspections': 'Semua pemeriksaan', 'Rejection reports': 'Laporan penolakan', 'Recheck due': 'Semak semula tiba masa',
    'Master data': 'Data induk', 'AQL table': 'Jadual AQL', 'Delete': 'Padam', 'Click again to delete': 'Klik sekali lagi untuk padam', 'Cancel': 'Batal', '(you)': '(anda)',
    /* login screen + sync status */
    'Welcome back': 'Selamat kembali', 'Sign in to continue to the IQC Portal.': 'Log masuk untuk terus ke Portal IQC.',
    'Username': 'Nama pengguna', 'Password': 'Kata laluan', 'Sign in': 'Log masuk', 'Signing in...': 'Sedang log masuk...',
    'Caps Lock is on': 'Caps Lock dihidupkan', 'Remember my username on this computer': 'Ingat nama pengguna saya pada komputer ini',
    'Forgot your password? Ask your administrator to reset it.': 'Lupa kata laluan? Minta pentadbir menetapkannya semula.',
    'Incoming Quality Control': 'Kawalan Kualiti Masuk', 'Incoming Quality Control Portal': 'Portal Kawalan Kualiti Masuk',
    'Record every receiving, check each lot against its AQL sampling plan and keep all checksheets in one place.': 'Rekod setiap penerimaan, semak setiap lot mengikut pelan persampelan AQL dan simpan semua lembaran semakan di satu tempat.',
    'Digital FR-QM-016(c) checksheets': 'Lembaran semakan digital FR-QM-016(c)', 'Lot check: New, Similar or Recheck': 'Semakan lot: Baru, Serupa atau Semak semula',
    'One shared record for the whole team': 'Satu rekod bersama untuk seluruh pasukan',
    'Synced with server': 'Disegerak dengan pelayan', 'Saving...': 'Menyimpan...', 'Not saved': 'Tidak disimpan',
    /* navigation + shell */
    'Dashboard': 'Papan Pemuka', 'Inspections': 'Pemeriksaan', 'Inspect': 'Periksa', 'Lot check': 'Semakan lot', 'Reports': 'Laporan',
    'Catalog': 'Katalog', 'Settings': 'Tetapan', 'Home': 'Utama', 'New': 'Baru', 'New receiving': 'Penerimaan baru', 'IQC': 'IQC',
    'Incoming quality control': 'Kawalan kualiti masuk', 'Tools': 'Alat',
    /* dashboard */
    'Received': 'Diterima', 'Pending': 'Belum selesai', 'Complete': 'Selesai', 'Rejected parts': 'Bahagian ditolak',
    'Parts by lot category': 'Bahagian mengikut kategori lot', 'New lot': 'Lot baru', 'Similar lot': 'Lot serupa', 'Recheck lot': 'Lot semak semula',
    'No parts entered yet.': 'Belum ada bahagian dimasukkan.', 'Latest receivings': 'Penerimaan terkini', 'View all': 'Lihat semua',
    'Nothing received yet.': 'Belum ada penerimaan.', 'Nothing received yet. Tap New to record a delivery.': 'Belum ada penerimaan. Tekan Baru untuk merekod penghantaran.',
    'Recheck due': 'Semakan semula perlu dibuat', 'Accepted vs rejected': 'Diterima lwn ditolak', 'accepted': 'diterima', 'rejected': 'ditolak',
    'No inspection results in this period.': 'Tiada keputusan pemeriksaan dalam tempoh ini.', 'Show less': 'Tunjuk kurang', 'Due today': 'Perlu hari ini',
    'Back up your data. ': 'Sandarkan data anda. ', 'Storage is almost full. ': 'Storan hampir penuh. ',
    'Export a backup, then remove old photos or data.': 'Eksport sandaran, kemudian buang foto atau data lama.',
    'No backup yet. Everything is stored only in this browser.': 'Belum ada sandaran. Semua data disimpan dalam pelayar ini sahaja.',
    'Export backup': 'Eksport sandaran', 'Later': 'Nanti',
    /* inspections list */
    'Search supplier, DO, part or lot number': 'Cari pembekal, DO, bahagian atau nombor lot', 'all': 'semua', 'pending': 'belum selesai', 'complete': 'selesai',
    'No match. Clear the search or filter.': 'Tiada padanan. Kosongkan carian atau penapis.', 'Parts not entered yet. Open to continue.': 'Bahagian belum dimasukkan. Buka untuk sambung.',
    'Pass': 'Lulus', 'Reject': 'Tolak', 'Fail': 'Gagal',
    /* new inspection + setup */
    'New receiving': 'Penerimaan baru', 'Record what arrived. It waits as Pending until you continue the inspection.': 'Rekod apa yang tiba. Ia kekal Belum selesai sehingga anda menyambung pemeriksaan.',
    'Supplier': 'Pembekal', 'DO number': 'Nombor DO', 'DO Number': 'Nombor DO', 'Date received': 'Tarikh diterima', 'Date Received': 'Tarikh diterima',
    'Select supplier': 'Pilih pembekal', 'Select model': 'Pilih model', 'Select part': 'Pilih bahagian', 'Select a supplier first': 'Pilih pembekal dahulu', 'Select a model first': 'Pilih model dahulu',
    'Model': 'Model', 'Save as pending': 'Simpan sebagai belum selesai', 'Next: enter quantities': 'Seterusnya: masukkan kuantiti',
    'Step 1 of 2: model, parts and lot numbers': 'Langkah 1 daripada 2: model, bahagian dan nombor lot',
    'Step 2 of 2: quantities, then inspect each lot on its checksheet': 'Langkah 2 daripada 2: kuantiti, kemudian periksa setiap lot pada helaian semakan',
    'Parts received (select one or more)': 'Bahagian diterima (pilih satu atau lebih)', 'Lot number': 'Nombor lot', 'Lot Number': 'Nombor lot',
    'Add models and parts in Catalog': 'Tambah model dan bahagian dalam Katalog', 'Add one in Catalog': 'Tambah satu dalam Katalog', 'No models for this supplier': 'Tiada model untuk pembekal ini',
    'This model has no parts yet. Add them in Catalog.': 'Model ini belum mempunyai bahagian. Tambah dalam Katalog.', 'Never received for this part': 'Tidak pernah diterima untuk bahagian ini',
    'Received before. Auto pass': 'Pernah diterima. Lulus automatik',
    /* results */
    'Enter results': 'Masukkan keputusan', 'Qty received': 'Kuantiti diterima', 'Qty': 'Kuantiti', 'UOM': 'UOM', 'AQL UOM': 'UOM AQL', 'COA status': 'Status COA', 'Select COA status': 'Pilih status COA',
    'Change parts': 'Tukar bahagian', 'Finish inspection': 'Selesaikan pemeriksaan', 'Update result': 'Kemas kini keputusan', 'Open checksheet': 'Buka helaian semakan',
    'Continue checksheet': 'Sambung helaian semakan', 'Continue inspection': 'Sambung pemeriksaan', 'Back to inspections': 'Kembali ke pemeriksaan', 'Back to results': 'Kembali ke keputusan',
    'The checksheet opens once the quantity is entered.': 'Helaian semakan dibuka selepas kuantiti dimasukkan.',
    'Similar lot: no inspection needed. Judgment is Pass.': 'Lot serupa: tiada pemeriksaan diperlukan. Keputusan ialah Lulus.',
    'Each part needs its quantity and COA status. Its checksheet must reach OK, or NG with ON HOLD or REJECTED chosen.': 'Setiap bahagian memerlukan kuantiti dan status COA. Helaian semakannya mesti mencapai OK, atau NG dengan DITAHAN atau DITOLAK dipilih.',
    'This inspection no longer exists.': 'Pemeriksaan ini sudah tiada.', 'This checksheet no longer exists.': 'Helaian semakan ini sudah tiada.',
    'No conversion set for this part. Set one in Catalog to calculate it automatically.': 'Tiada penukaran ditetapkan untuk bahagian ini. Tetapkan dalam Katalog untuk pengiraan automatik.',
    'This part uses the standard template specs. Set its real specs in Catalog.': 'Bahagian ini menggunakan spesifikasi templat standard. Tetapkan spesifikasi sebenar dalam Katalog.',
    /* lot check */
    'Read the lot number on the part, then see how to treat it.': 'Baca nombor lot pada bahagian, kemudian lihat cara mengendalikannya.', 'By part': 'Mengikut bahagian', 'Search lot number': 'Cari nombor lot',
    'Type a lot number': 'Taip nombor lot', 'Search': 'Cari', 'Last inspected': 'Terakhir diperiksa', 'Recheck due since': 'Semak semula perlu sejak', 'Becomes recheck on': 'Menjadi semak semula pada',
    'Choose the supplier, model and part, then type the lot number. The result appears here straight away.': 'Pilih pembekal, model dan bahagian, kemudian taip nombor lot. Keputusan dipaparkan di sini serta-merta.',
    'Search a lot number across every supplier, model and part. You can filter the results afterwards.': 'Cari nombor lot merentas semua pembekal, model dan bahagian. Anda boleh menapis keputusan kemudian.',
    'Auto pass. No inspection needed.': 'Lulus automatik. Tiada pemeriksaan diperlukan.',
    'Full inspection. This lot has not been received for this part before.': 'Pemeriksaan penuh. Lot ini belum pernah diterima untuk bahagian ini.',
    'Inspect again. The last inspection was 3 months ago or more.': 'Periksa semula. Pemeriksaan terakhir ialah 3 bulan lalu atau lebih.',
    'All suppliers': 'Semua pembekal', 'All models': 'Semua model', 'All parts': 'Semua bahagian', 'Clear filters': 'Kosongkan penapis', 'Not received': 'Tidak diterima',
    /* checksheet */
    'Checksheet': 'Helaian semakan', 'Key in': 'Masukkan data', 'Summary': 'Ringkasan', 'Print / Save PDF': 'Cetak / Simpan PDF', 'Date inspected': 'Tarikh diperiksa', 'Visual': 'Visual', 'Dimensional': 'Dimensi', 'Overall': 'Keseluruhan',
    '\u2713 Good': '\u2713 Baik', 'Mark unchecked pieces good': 'Tandakan kepingan belum diperiksa sebagai baik', 'Clear all': 'Kosongkan semua', 'checked': 'diperiksa', 'of': 'daripada',
    'Detail checklist: appearance result': 'Senarai semak terperinci: keputusan rupa', 'Choose what to mark, then tap the piece boxes. Tap a marked box again to clear it.': 'Pilih apa yang hendak ditanda, kemudian ketik kotak kepingan. Ketik kotak bertanda sekali lagi untuk memadam.',
    'Press Enter to jump to the next box. Out-of-spec values turn red. Scroll sideways for more samples.': 'Tekan Enter untuk ke kotak seterusnya. Nilai di luar spesifikasi bertukar merah. Tatal ke tepi untuk lebih banyak sampel.',
    'Done: view summary': 'Siap: lihat ringkasan', 'Checked by': 'Disemak oleh', 'Verified by': 'Disahkan oleh', 'Verified By': 'Disahkan oleh', 'Approved by': 'Diluluskan oleh', 'Quality inspector': 'Pemeriksa kualiti',
    'QC supervisor or engineer': 'Penyelia QC atau jurutera', 'QA manager or executive': 'Pengurus atau eksekutif QA', 'Name': 'Nama', 'Remark': 'Catatan', 'Remarks': 'Catatan',
    'Add defect notes if any': 'Tambah nota kecacatan jika ada', 'Waiting for the lot quantity': 'Menunggu kuantiti lot', 'Waiting for the lot quantity.': 'Menunggu kuantiti lot.',
    'Enter the quantity to see how many pieces to inspect.': 'Masukkan kuantiti untuk melihat berapa keping perlu diperiksa.', 'Lot size': 'Saiz lot', 'Sample (n)': 'Sampel (n)',
    'Add photo': 'Tambah foto', 'Add photo (optional)': 'Tambah foto (pilihan)', 'Change photo': 'Tukar foto', 'Remove photo': 'Buang foto', 'No photo': 'Tiada foto',
    'Could not read that image.': 'Tidak dapat membaca imej itu.', 'Clear all visual results for this checksheet?': 'Kosongkan semua keputusan visual untuk helaian semakan ini?',
    'Disposition': 'Pelupusan', 'Disposition and sign-off': 'Pelupusan dan tandatangan', 'Dimensional and physical': 'Dimensi dan fizikal', 'Appearance': 'Rupa',
    'The lot is NG. Choose ON HOLD or REJECTED.': 'Lot ini NG. Pilih DITAHAN atau DITOLAK.',
    'Enter the quantity received (and the lot size for AQL) on the results page first. The checksheet needs it to work out how many pieces to inspect.': 'Masukkan kuantiti diterima (dan saiz lot untuk AQL) pada halaman keputusan dahulu. Helaian semakan memerlukannya untuk mengira bilangan keping yang diperiksa.',
    'Out of spec': 'Di luar spesifikasi', 'Measured avg': 'Purata diukur', 'Lowest to highest': 'Terendah ke tertinggi', 'Specification': 'Spesifikasi', 'Result': 'Keputusan', 'Results': 'Keputusan', 'Status': 'Status',
    'Visual checkpoints': 'Titik semakan visual', 'Dimensional verification limits and averages': 'Had dan purata pengesahan dimensi', 'Visual status': 'Status visual',
    /* reports */
    'Rejection rate': 'Kadar penolakan', 'Rejection rate by part': 'Kadar penolakan mengikut bahagian', 'No completed inspections yet.': 'Belum ada pemeriksaan selesai.',
    'Each lot of a part counts once, including auto-passed similar lots.': 'Setiap lot sesuatu bahagian dikira sekali, termasuk lot serupa yang lulus automatik.',
    'Supplier scorecard': 'Kad skor pembekal', 'Rejection rate per month for the last 6 months.': 'Kadar penolakan sebulan bagi 6 bulan lepas.', 'rejection rate': 'kadar penolakan',
    'Date': 'Tarikh', 'Category': 'Kategori', 'Lot': 'Lot', 'Part': 'Bahagian', 'Part number': 'Nombor bahagian', 'Part Number': 'Nombor bahagian', 'Part name': 'Nama bahagian', 'Part Name': 'Nama bahagian',
    /* catalog */
    'Suppliers, models and parts, with units and photos.': 'Pembekal, model dan bahagian, dengan unit dan foto.', 'Add supplier': 'Tambah pembekal', 'Add model': 'Tambah model', 'Add part': 'Tambah bahagian',
    'Supplier name': 'Nama pembekal', 'Model name': 'Nama model', 'Remove': 'Buang', 'Cancel': 'Batal', 'Close': 'Tutup', 'Save specs': 'Simpan spesifikasi', 'Reset to standard template': 'Set semula ke templat standard',
    'Checksheet specs': 'Spesifikasi helaian semakan', 'Part photo (optional)': 'Foto bahagian (pilihan)', 'Replace photo': 'Ganti foto', 'Receiving UOM': 'UOM penerimaan', 'Dismiss': 'Tolak',
    'No parts yet. Add a supplier, a model, then a part above.': 'Belum ada bahagian. Tambah pembekal, model, kemudian bahagian di atas.', 'No parts match. Clear the filters.': 'Tiada bahagian sepadan. Kosongkan penapis.',
    'Search part number or name': 'Cari nombor atau nama bahagian', 'Pick a supplier to filter models': 'Pilih pembekal untuk menapis model',
    /* settings */
    'Backup and move data': 'Sandar dan pindah data', 'Merge into this device': 'Gabung ke peranti ini', 'Replace everything': 'Ganti semuanya', 'Clear all data': 'Padam semua data',
    'Backup merged into this device.': 'Sandaran digabungkan ke peranti ini.', 'This device now holds exactly what was in the backup.': 'Peranti ini kini mengandungi tepat apa yang ada dalam sandaran.',
    'This file is not a valid backup.': 'Fail ini bukan sandaran yang sah.', 'This file is not an IQC Portal backup.': 'Fail ini bukan sandaran IQC Portal.', 'Could not read that file.': 'Tidak dapat membaca fail itu.',
    'Delete all inspections and catalog data?': 'Padam semua pemeriksaan dan data katalog?',
    'Preferences': 'Keutamaan', 'Appearance': 'Paparan', 'Light': 'Cerah', 'Dark': 'Gelap', 'Language': 'Bahasa', 'Install on this device': 'Pasang pada peranti ini', 'Install app': 'Pasang aplikasi',
    'Last backup': 'Sandaran terakhir', 'Keyboard shortcuts': 'Pintasan papan kekunci',
    'Open this page from a web address (https) in Chrome or Safari, then use Add to Home Screen or Install to run it like an app.': 'Buka halaman ini daripada alamat web (https) dalam Chrome atau Safari, kemudian guna Tambah ke Skrin Utama atau Pasang untuk menjalankannya seperti aplikasi.',
    'No backup yet. Use Export below.': 'Belum ada sandaran. Guna Eksport di bawah.',
    /* new components */
    'Saved on this device': 'Disimpan pada peranti ini', 'Saving...': 'Menyimpan...', 'No backup yet': 'Belum ada sandaran', 'Undo': 'Buat asal', 'Data removed': 'Data dibuang',
    'Receiving deleted': 'Penerimaan dipadam', 'Supplier removed': 'Pembekal dibuang', 'Model removed': 'Model dibuang', 'Part removed': 'Bahagian dibuang',
    'Defect photos': 'Foto kecacatan', 'Defect Photos': 'Foto kecacatan', 'Optional. Up to 6 photos, printed on the checksheet.': 'Pilihan. Sehingga 6 foto, dicetak pada helaian semakan.',
    'Take photo': 'Ambil foto', 'Choose photos': 'Pilih foto', 'Note (optional)': 'Nota (pilihan)', 'Maximum 6 photos per lot.': 'Maksimum 6 foto setiap lot.', 'Sign here': 'Tandatangan di sini', 'Clear signature': 'Padam tandatangan',
    'Keyboard shortcuts ': 'Pintasan papan kekunci', 'Go to Dashboard, Inspections, Lot check, Reports, Catalog, Settings': 'Ke Papan Pemuka, Pemeriksaan, Semakan lot, Laporan, Katalog, Tetapan', 'Jump to the search box': 'Lompat ke kotak carian',
    'Switch dark or light mode': 'Tukar mod gelap atau cerah', 'Switch language (English / Bahasa Melayu)': 'Tukar bahasa (English / Bahasa Melayu)', 'Show or hide this list': 'Tunjuk atau sembunyi senarai ini',
    'Close this list or leave a field': 'Tutup senarai ini atau keluar dari medan', 'On a checksheet': 'Pada helaian semakan', 'Mark pieces as Good': 'Tandakan kepingan sebagai Baik',
    'Mark pieces with defect a, b, c ...': 'Tandakan kepingan dengan kecacatan a, b, c ...', 'Next measurement box': 'Kotak ukuran seterusnya', 'Move between measurement boxes': 'Bergerak antara kotak ukuran',
    'Go to Dashboard, Inspections, Lot check, Reports, Catalog, Settings ': 'Ke Papan Pemuka, Pemeriksaan, Semakan lot, Laporan, Katalog, Tetapan', 'New receiving ': 'Penerimaan baru', 'Mark unchecked pieces good ': 'Tandakan kepingan belum diperiksa sebagai baik',
    'Incoming inspection': 'Pemeriksaan masuk', 'All inspections': 'Semua pemeriksaan', 'Rejected': 'Ditolak', 'Master data': 'Data induk', 'Rejection reports': 'Laporan penolakan',
    'Summary': 'Ringkasan', 'Results by day': 'Keputusan mengikut hari', 'Total': 'Jumlah', 'Share': 'Bahagian', 'Accepted': 'Diterima', 'Rejected parts ': 'Bahagian ditolak',
    'Lots to inspect again: last inspected about 3 months ago.': 'Lot untuk diperiksa semula: terakhir diperiksa kira-kira 3 bulan lalu.', 'Recheck date': 'Tarikh semak semula',
    'Last inspected': 'Terakhir diperiksa', 'Parts': 'Bahagian', 'Menu': 'Menu', 'recheck': 'semak semula', 'rejected ': 'ditolak',
    'AQL table': 'Jadual AQL', 'Date inspected': 'Tarikh diperiksa', 'Show every inspection with this lot': 'Tunjuk setiap pemeriksaan dengan lot ini', 'Save changes': 'Simpan perubahan', 'Discard': 'Buang perubahan', 'Reset to standard': 'Set semula ke standard',
    'Open': 'Buka', 'Qty': 'Kuantiti', 'Code letter': 'Huruf kod', 'Accept (Ac)': 'Terima (Ac)', 'Reject (Re)': 'Tolak (Re)', 'Sample size (n)': 'Saiz sampel (n)',
    'Key in the day the lot was inspected. It shows in the lists, in Lot check and on checksheets already started.': 'Masukkan hari lot diperiksa. Ia dipaparkan dalam senarai, Semakan lot dan helaian semakan yang sudah dimulakan.',
    'Excel': 'Excel', 'PDF': 'PDF'
  };
  Object.keys(D).forEach(function (k) { var t = k.trim(); if (t !== k && D[t] === undefined) D[t] = D[k].trim(); });
  /* dynamic text: [regex, replacement] */
  var PAT = [
    [/^Overdue (\d+) d$/, 'Lewat $1 hari'], [/^Due in (\d+) d$/, 'Perlu dalam $1 hari'], [/^Show all (\d+)$/, 'Tunjuk semua $1'],
    [/^(\d+) lots$/, '$1 lot'], [/^(\d+) Pass \/ (\d+) Reject$/, '$1 Lulus / $2 Tolak'], [/^(\d+) accepted$/, '$1 diterima'], [/^(\d+) rejected$/, '$1 ditolak'],
    [/^Your last backup was (\d+) days ago\.$/, 'Sandaran terakhir anda ialah $1 hari lalu.'], [/^Last backup: today$/, 'Sandaran terakhir: hari ini'], [/^Last backup: 1 day ago$/, 'Sandaran terakhir: 1 hari lalu'],
    [/^Last backup: (\d+) days ago$/, 'Sandaran terakhir: $1 hari lalu'], [/^Storage (\d+)% full$/, 'Storan $1% penuh'], [/^Storage used on this device: (\d+)%$/, 'Storan digunakan pada peranti ini: $1%'],
    [/^Received (\d+) time\(s\)$/, 'Diterima $1 kali'], [/^Lot (.+)$/, 'Lot $1'], [/^DO (.+)$/, 'DO $1'], [/^Received (\d{1,2} \w{3} \d{4})$/, 'Diterima $1'],
    [/^Pending \((\d+) of (\d+) samples measured\)$/, 'Belum selesai ($1 daripada $2 sampel diukur)']
  ];
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  var lang = 'en', obs = null, busy = false;

  function tr(s) {
    var t = s.trim();
    if (!t) return null;
    var out = D[t];
    if (out === undefined) { for (var i = 0; i < PAT.length; i++) if (PAT[i][0].test(t)) { out = t.replace(PAT[i][0], PAT[i][1]); break; } }
    if (out === undefined || out === t) return null;
    return s.replace(t, out);
  }
  function skip(el) {
    return !el || (el.closest && el.closest('.iqc, script, style, textarea, #fx-bg, [data-no-i18n]'));
  }
  function doText(n) {
    var p = n.parentNode; if (skip(p)) return;
    if (lang === 'bm') {
      if (n.__en !== undefined && n.__bm === n.nodeValue) return;     /* our own write */
      var o = tr(n.nodeValue);
      if (o !== null) { n.__en = n.nodeValue; n.__bm = o; n.nodeValue = o; }
    } else if (n.__en !== undefined && n.__bm === n.nodeValue) { n.nodeValue = n.__en; delete n.__en; delete n.__bm; }
  }
  function doAttrs(el) {
    if (skip(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute(a);
      if (v === null) continue;
      var k = '__en_' + a;
      if (lang === 'bm') {
        if (el[k] !== undefined && el.getAttribute(a) === el[k + 'bm']) continue;
        var o = tr(v);
        if (o !== null) { el[k] = v; el[k + 'bm'] = o; el.setAttribute(a, o); }
      } else if (el[k] !== undefined && el.getAttribute(a) === el[k + 'bm']) { el.setAttribute(a, el[k]); el[k] = undefined; el[k + 'bm'] = undefined; }
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    doAttrs(root);
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  function run(muts) {
    if (busy) return; busy = true;
    try {
      if (!muts) { walk(document.getElementById('root')); document.querySelectorAll('.fxc-toast,.fxc-modal').forEach(walk); }
      else muts.forEach(function (m) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
      });
    } finally { busy = false; }
  }
  function start() {
    var root = document.documentElement;
    obs = new MutationObserver(function (m) { if (lang === 'bm') run(m); });
    obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function set(l) {
    lang = l === 'bm' ? 'bm' : 'en';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.documentElement.setAttribute('lang', lang === 'bm' ? 'ms' : 'en');
    run(null);
    window.dispatchEvent(new Event('iqc-lang'));
  }
  window.__iqcLang = { get: function () { return lang; }, set: set };
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  lang = saved === 'bm' ? 'bm' : 'en';
  start();
  document.addEventListener('DOMContentLoaded', function () { if (lang === 'bm') run(null); });
  if (lang === 'bm') { document.documentElement.setAttribute('lang', 'ms'); setTimeout(function () { run(null); }, 0); }
})();
