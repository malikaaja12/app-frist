const app = {
  state: {
    activeTab: "jurnal",
    currentMonth: new Date().toISOString().slice(0, 7), // YYYY-MM format
    jurnals: [],
    settings: { akuns: [], kelompoks: [] },
  },
  chartInstance: null,

  init() {
    this.loadData(this.state.currentMonth);
    this.addEventListeners();
    this.changeTab(this.state.activeTab, true);
  },
  loadData(month) {
    const dataKey = `accountingApp_${month}`;
    const data = localStorage.getItem(dataKey);

    this.state.currentMonth = month;

    if (data) {
      const parsedData = JSON.parse(data);
      this.state.jurnals = parsedData.jurnals || [];
      this.state.settings = parsedData.settings || this.getDefaultSettings();
    } else {
      // Jika tidak ada data untuk bulan ini, reset ke default
      this.state.jurnals = [];
      // Coba cari setting dari bulan sebelumnya, jika tidak ada, gunakan default
      const anySettings = this.findLatestSettings();
      this.state.settings = anySettings || this.getDefaultSettings();
    }
    this.saveData(); // Simpan state (termasuk currentMonth)
  },
  findLatestSettings() {
    const keys = Object.keys(localStorage).filter((k) =>
      k.startsWith("accountingApp_")
    );
    if (keys.length === 0) return null;
    keys.sort().reverse(); // Urutkan dari terbaru
    const latestData = localStorage.getItem(keys[0]);
    return latestData ? JSON.parse(latestData).settings : null;
  },
  getDefaultSettings() {
    return {
      akuns: [
        { name: "Kas", type: "Aset" },
        { name: "Bank", type: "Aset" },
        { name: "Kas Kecil", type: "Aset" },
        { name: "Piutang Karyawan", type: "Aset" },
        { name: "Piutang Lainnya", type: "Aset" },
        { name: "Piutang Usaha", type: "Aset" },
        { name: "Persediaan Sparepart", type: "Aset" },
        { name: "Perlengkapan Kantor", type: "Aset" },
        { name: "Peralatan Usaha", type: "Aset" },
        { name: "Utang Usaha", type: "Liabilitas" },
        { name: "Utang Bank", type: "Liabilitas" },
        { name: "Modal", type: "Ekuitas" },
        { name: "Pendapatan Jasa", type: "Pendapatan" },
        { name: "Pendapatan Penjualan", type: "Pendapatan" },
        { name: "Beban Gaji", type: "Beban" },
        { name: "Beban Transportasi", type: "Beban" },
        { name: "Beban Sewa", type: "Beban" },
        { name: "Beban Lainnya", type: "Beban" },
      ],
      kelompoks: [
        "Tim Yudi",
        "Tim Aziz",
        "Tim Sukma",
        "Tim Rfaid",
        "Tim Arya",
        "Tim Dafa",
        "Tim Farel",
        "Tim P.Deni",
        "Proyek A",
        "Operasional Kantor",
      ],
    };
  },
  saveData() {
    const dataKey = `accountingApp_${this.state.currentMonth}`;
    const dataToSave = {
      jurnals: this.state.jurnals,
      settings: this.state.settings,
    };
    localStorage.setItem(dataKey, JSON.stringify(dataToSave));
    // Save a separate key for global state like activeTab
    localStorage.setItem(
      "accountingApp_global",
      JSON.stringify({ activeTab: this.state.activeTab })
    );
  },
  saveDataForCurrentMonth() {
    this.saveData();
    this.showModal(
      "Sukses",
      `Data untuk periode ${this.formatMonth(
        this.state.currentMonth
      )} telah berhasil disimpan.`
    );
  },
  resetData() {
    this.showModal(
      "Konfirmasi Reset",
      `Apakah Anda yakin ingin mereset semua data untuk periode <strong>${this.formatMonth(
        this.state.currentMonth
      )}</strong>? Tindakan ini tidak dapat dibatalkan.`,
      [
        {
          text: "Ya, Reset",
          class: "bg-red-600 hover:bg-red-700",
          callback: () => this.executeReset(),
        },
        {
          text: "Batal",
          class: "bg-gray-600 hover:bg-gray-700",
          callback: () => this.closeModal(),
        },
      ]
    );
  },
  executeReset() {
    const dataKey = `accountingApp_${this.state.currentMonth}`;
    localStorage.removeItem(dataKey);
    this.loadData(this.state.currentMonth);
    this.renderAll();
    this.changeTab("jurnal", true);
    this.showModal(
      "Sukses",
      `Data untuk periode ${this.formatMonth(
        this.state.currentMonth
      )} telah direset.`
    );
  },
  addEventListeners() {
    // Event listener akan ditambahkan saat tab dirender
  },
  addInputRow() {
    const tbody = document.getElementById("jurnal-input-body");
    const newRow = document.createElement("tr");
    // Default date is today, but if currentMonth is in the past, default to the 1st of that month
    const defaultDate = new Date(this.state.currentMonth + "-02")
      .toISOString()
      .split("T")[0];
    newRow.innerHTML = `
                <td class="p-1" style="min-width: 150px;"><input type="date" class="input-tanggal" value="${defaultDate}" required></td>
                <td class="p-1" style="min-width: 200px;"><input type="text" class="input-keterangan" placeholder="Keterangan transaksi" required></td>
                <td class="p-1" style="min-width: 180px;"><select class="input-akun-debit" required>${this.getAkunOptions(
                  true
                )}</select></td>
                <td class="p-1" style="min-width: 180px;"><select class="input-akun-kredit" required>${this.getAkunOptions(
                  true
                )}</select></td>
                <td class="p-1" style="min-width: 140px;"><input type="number" class="input-jumlah" placeholder="0" min="0" required></td>
                <td class="p-1" style="min-width: 160px;"><select class="input-kelompok" required>${this.getKelompokOptions(
                  true
                )}</select></td>
                <td class="p-1 text-center"><button class="delete-row-btn text-gray-400 hover:text-red-500 p-2"><i class="fas fa-trash-alt"></i></button></td>
            `;
    tbody.appendChild(newRow);
  },
  saveJurnals() {
    const rows = document.querySelectorAll("#jurnal-input-body tr");
    const newJurnals = [];
    let hasError = false;
    let wrongMonthError = false;

    rows.forEach((row) =>
      row
        .querySelectorAll("input, select")
        .forEach((el) => el.classList.remove("input-error"))
    );

    const validRows = [];
    rows.forEach((row) => {
      const tanggal = row.querySelector(".input-tanggal").value;
      const keterangan = row.querySelector(".input-keterangan").value.trim();
      const jumlah = parseFloat(row.querySelector(".input-jumlah").value) || 0;

      if (tanggal && tanggal.slice(0, 7) !== this.state.currentMonth) {
        wrongMonthError = true;
        row.querySelector(".input-tanggal").classList.add("input-error");
      }

      if (keterangan && jumlah > 0) {
        validRows.push(row);
      } else if (keterangan || jumlah > 0) {
        hasError = true;
        row.querySelectorAll("input, select").forEach((el) => {
          if (!el.value) el.classList.add("input-error");
        });
      }
    });

    if (wrongMonthError) {
      this.showModal(
        "Peringatan",
        `Tanggal transaksi harus berada dalam periode aktif saat ini (${this.formatMonth(
          this.state.currentMonth
        )}).`
      );
      return;
    }

    if (hasError) {
      this.showModal(
        "Peringatan",
        "Beberapa baris tidak lengkap. Pastikan semua kolom yang diperlukan terisi dengan benar."
      );
      return;
    }

    if (validRows.length === 0) {
      this.showModal("Info", "Tidak ada data valid untuk disimpan.");
      return;
    }

    const batchNoBukti = `TRX-${Date.now()}`;
    const firstRow = validRows[0];
    const batchTanggal = firstRow.querySelector(".input-tanggal").value;
    const batchKelompok = firstRow.querySelector(".input-kelompok").value;

    validRows.forEach((row) => {
      const jumlah = parseFloat(row.querySelector(".input-jumlah").value);
      const akunDebit = row.querySelector(".input-akun-debit").value;
      const akunKredit = row.querySelector(".input-akun-kredit").value;
      const keterangan = row.querySelector(".input-keterangan").value.trim();

      const baseEntry = {
        tanggal: batchTanggal,
        noBukti: batchNoBukti,
        keterangan: keterangan,
        kelompok: batchKelompok,
      };

      newJurnals.push({
        ...baseEntry,
        id: Date.now() + Math.random(),
        akun: akunDebit,
        debit: jumlah,
        kredit: 0,
      });
      newJurnals.push({
        ...baseEntry,
        id: Date.now() + Math.random(),
        akun: akunKredit,
        debit: 0,
        kredit: jumlah,
      });
    });

    this.state.jurnals.push(...newJurnals);
    this.saveData();
    this.renderJurnalTable();
    document.getElementById("jurnal-input-body").innerHTML = "";
    this.addInputRow();
    this.showModal(
      "Sukses",
      `${
        validRows.length
      } transaksi berhasil disimpan untuk periode ${this.formatMonth(
        this.state.currentMonth
      )}!`
    );
  },
  deleteJurnal(noBukti) {
    this.showModal(
      "Konfirmasi Hapus",
      `Yakin ingin menghapus semua entri untuk transaksi ini?`,
      [
        {
          text: "Ya, Hapus",
          class: "bg-red-600 hover:bg-red-700",
          callback: () => this.executeDelete(noBukti),
        },
        {
          text: "Batal",
          class: "bg-gray-600 hover:bg-gray-700",
          callback: () => this.closeModal(),
        },
      ]
    );
  },
  executeDelete(noBukti) {
    this.state.jurnals = this.state.jurnals.filter(
      (j) => j.noBukti !== noBukti
    );
    this.saveData();
    this.renderAll();
    this.showModal("Sukses", `Transaksi ${noBukti} dihapus.`);
  },
  addAkun() {
    const nameInput = document.getElementById("new-akun-name");
    const typeInput = document.getElementById("new-akun-tipe");
    const name = nameInput.value.trim();
    if (!name) return;
    if (
      this.state.settings.akuns.some(
        (a) => a.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      this.showModal("Peringatan", "Nama akun sudah ada.");
      return;
    }
    this.state.settings.akuns.push({ name, type: typeInput.value });
    this.saveData();
    this.renderPengaturan();
    this.populateDropdowns();
    nameInput.value = "";
    this.showModal("Sukses", "Akun baru berhasil ditambahkan.");
  },
  deleteAkun(name) {
    this.showModal(
      "Konfirmasi Hapus",
      `Hapus akun "${name}"? Ini tidak akan menghapus transaksi yang sudah ada yang menggunakan akun ini.`,
      [
        {
          text: "Ya, Hapus",
          class: "bg-red-600 hover:bg-red-700",
          callback: () => {
            this.state.settings.akuns = this.state.settings.akuns.filter(
              (a) => a.name !== name
            );
            this.saveData();
            this.renderPengaturan();
            this.populateDropdowns();
            this.closeModal();
          },
        },
        {
          text: "Batal",
          class: "bg-gray-600 hover:bg-gray-700",
          callback: () => this.closeModal(),
        },
      ]
    );
  },
  addKelompok() {
    const nameInput = document.getElementById("new-kelompok-name");
    const name = nameInput.value.trim();
    if (!name) return;
    if (
      this.state.settings.kelompoks.some(
        (k) => k.toLowerCase() === name.toLowerCase()
      )
    ) {
      this.showModal("Peringatan", "Nama kelompok sudah ada.");
      return;
    }
    this.state.settings.kelompoks.push(name);
    this.saveData();
    this.renderPengaturan();
    this.populateDropdowns();
    nameInput.value = "";
    this.showModal("Sukses", "Kelompok baru berhasil ditambahkan.");
  },
  deleteKelompok(name) {
    this.showModal("Konfirmasi Hapus", `Hapus kelompok "${name}"?`, [
      {
        text: "Ya, Hapus",
        class: "bg-red-600 hover:bg-red-700",
        callback: () => {
          this.state.settings.kelompoks = this.state.settings.kelompoks.filter(
            (k) => k !== name
          );
          this.saveData();
          this.renderPengaturan();
          this.populateDropdowns();
          this.closeModal();
        },
      },
      {
        text: "Batal",
        class: "bg-gray-600 hover:bg-gray-700",
        callback: () => this.closeModal(),
      },
    ]);
  },
  renderAll() {
    const tab = this.state.activeTab;
    if (tab === "jurnal") this.renderJurnalTab();
    else if (tab === "bukuBesar") this.renderBukuBesarTab();
    else if (tab === "labaRugi") this.renderLabaRugiTab();
    else if (tab === "pengaturan") this.renderPengaturanTab();
  },
  changeTab(tabName, forceRender = false) {
    if (this.state.activeTab === tabName && !forceRender) return;
    this.state.activeTab = tabName;
    document
      .querySelectorAll(".tab-content")
      .forEach((tab) => tab.classList.add("hidden"));
    document.getElementById(`${tabName}-tab`).classList.remove("hidden");
    document.querySelectorAll(".tab-button").forEach((button) => {
      button.classList.remove("active");
      if (button.dataset.tab === tabName) button.classList.add("active");
    });
    this.renderAll();
    this.saveData();
  },
  populateDropdowns() {
    if (document.getElementById("bb-akun-select")) {
      document.getElementById("bb-akun-select").innerHTML =
        this.getAkunOptions(true);
      document.getElementById("bb-kelompok-filter").innerHTML =
        this.getKelompokOptions(true, "Semua Kelompok");
    }
    if (document.getElementById("lr-kelompok-filter")) {
      document.getElementById("lr-kelompok-filter").innerHTML =
        this.getKelompokOptions(true, "Semua Kelompok");
    }
  },
  getAkunOptions(includePlaceholder = false) {
    let options = includePlaceholder
      ? '<option value="">-- Pilih Akun --</option>'
      : "";
    this.state.settings.akuns
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((akun) => {
        options += `<option value="${akun.name}">${akun.name}</option>`;
      });
    return options;
  },
  getKelompokOptions(
    includePlaceholder = false,
    placeholderText = "-- Pilih Kelompok --"
  ) {
    let options = includePlaceholder
      ? `<option value="">-- ${placeholderText} --</option>`
      : "";
    this.state.settings.kelompoks.sort().forEach((k) => {
      options += `<option value="${k}">${k}</option>`;
    });
    return options;
  },
  renderJurnalTab() {
    const container = document.getElementById("jurnal-tab");
    container.innerHTML = `
                <div class="mb-4 bg-blue-100 border-l-4 border-blue-500 text-blue-700 p-4 rounded-md" role="alert">
                    <p class="font-bold">Periode Aktif: ${this.formatMonth(
                      this.state.currentMonth
                    )}</p>
                    <p>Semua transaksi yang Anda masukkan akan disimpan untuk periode ini.</p>
                </div>
                <section class="bg-white p-6 rounded-lg shadow-sm mb-6">
                    <h2 class="text-xl font-semibold mb-2">Input Transaksi</h2>
                    <p class="text-sm text-gray-500 mb-4">Masukkan setiap transaksi dalam satu baris. Semua baris yang disimpan bersamaan akan menjadi satu kelompok transaksi.</p>
                    <div class="overflow-x-auto">
                        <table id="jurnal-input-table" class="min-w-full">
                            <thead>
                                <tr>
                                    <th class="p-2 text-left text-xs font-medium text-gray-500 uppercase">Tanggal</th>
                                    <th class="p-2 text-left text-xs font-medium text-gray-500 uppercase">Keterangan</th>
                                    <th class="p-2 text-left text-xs font-medium text-gray-500 uppercase">Akun Debit</th>
                                    <th class="p-2 text-left text-xs font-medium text-gray-500 uppercase">Akun Kredit</th>
                                    <th class="p-2 text-left text-xs font-medium text-gray-500 uppercase">Jumlah (Rp)</th>
                                    <th class="p-2 text-left text-xs font-medium text-gray-500 uppercase">Kelompok</th>
                                    <th class="p-2 text-left text-xs font-medium text-gray-500 uppercase">Aksi</th>
                                </tr>
                            </thead>
                            <tbody id="jurnal-input-body"></tbody>
                        </table>
                    </div>
                    <div class="mt-4 flex flex-wrap gap-2 justify-end">
                        <button id="add-row-btn" class="inline-flex items-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"><i class="fas fa-plus mr-2"></i>Tambah Baris</button>
                        <button id="save-jurnals-btn" class="inline-flex items-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"><i class="fas fa-save mr-2"></i>Simpan Transaksi</button>
                    </div>
                </section>
                <section class="bg-white p-6 rounded-lg shadow-sm">
                    <h2 class="text-xl font-semibold mb-4">Daftar Jurnal (Riwayat Transaksi)</h2>
                    <div id="jurnal-list-container" class="space-y-4"></div>
                </section>`;
    this.renderJurnalTable();
    this.addInputRow();
    document
      .getElementById("add-row-btn")
      .addEventListener("click", () => this.addInputRow());
    document
      .getElementById("save-jurnals-btn")
      .addEventListener("click", () => this.saveJurnals());
    document
      .getElementById("jurnal-input-body")
      .addEventListener("click", (e) => {
        if (e.target.closest(".delete-row-btn"))
          e.target.closest("tr").remove();
      });
  },
  renderJurnalTable() {
    const container = document.getElementById("jurnal-list-container");
    if (!container) return;
    container.innerHTML = "";
    const groupedJurnals = this.state.jurnals.reduce((acc, j) => {
      (acc[j.noBukti] = acc[j.noBukti] || []).push(j);
      return acc;
    }, {});

    const sortedNoBukti = Object.keys(groupedJurnals).sort((a, b) => {
      const dateA = new Date(groupedJurnals[a][0].tanggal);
      const dateB = new Date(groupedJurnals[b][0].tanggal);
      return dateB - dateA;
    });

    if (sortedNoBukti.length === 0) {
      container.innerHTML = `<div class="text-center py-8 text-gray-500">Belum ada jurnal yang tersimpan untuk periode ${this.formatMonth(
        this.state.currentMonth
      )}.</div>`;
      return;
    }

    sortedNoBukti.forEach((noBukti) => {
      const entries = groupedJurnals[noBukti];
      const firstEntry = entries[0];
      let tableRows = "";

      const transactionsByKeterangan = entries.reduce((acc, j) => {
        if (!acc[j.keterangan]) {
          acc[j.keterangan] = {
            debit: 0,
            kredit: 0,
            akunDebit: "",
            akunKredit: "",
          };
        }
        if (j.debit > 0) {
          acc[j.keterangan].debit += j.debit;
          acc[j.keterangan].akunDebit = j.akun;
        }
        if (j.kredit > 0) {
          acc[j.keterangan].kredit += j.kredit;
          acc[j.keterangan].akunKredit = j.akun;
        }
        return acc;
      }, {});

      Object.entries(transactionsByKeterangan).forEach(([keterangan, trx]) => {
        tableRows += `
                    <tr class="hover:bg-gray-50">
                        <td class="px-4 py-2 pl-8">
                            <div class="text-sm font-medium text-gray-800">${keterangan}</div>
                            <div class="text-xs text-gray-500 italic">${
                              trx.akunDebit
                            } (D) -> ${trx.akunKredit} (K)</div>
                        </td>
                        <td class="px-4 py-2 text-sm text-right">${this.formatCurrency(
                          trx.debit
                        )}</td>
                        <td class="px-4 py-2 text-sm text-right">${this.formatCurrency(
                          trx.kredit
                        )}</td>
                    </tr>
                `;
      });

      const groupHtml = `
                    <div class="border rounded-lg overflow-hidden">
                        <div class="bg-gray-50 p-3 flex justify-between items-center flex-wrap gap-2">
                            <div>
                                <p class="font-semibold text-gray-800">${
                                  firstEntry.noBukti
                                }</p>
                                <p class="text-sm text-gray-500">${
                                  firstEntry.tanggal
                                } | Kelompok: ${
        firstEntry.kelompok || "Lainnya"
      }</p>
                            </div>
                             <div class="flex items-center gap-2">
                                <button onclick="app.analyzeTransaction(event, '${noBukti}')" class="gemini-button inline-flex items-center text-xs py-1 px-3 border border-transparent shadow-sm font-medium rounded-md text-white bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700">
                                    <i class="fas fa-magic mr-1"></i>
                                    <span class="btn-text">Analisis</span>
                                    <i class="fas fa-spinner fa-spin"></i>
                                </button>
                                <button onclick="app.deleteJurnal('${noBukti}')" class="text-gray-400 hover:text-red-600 text-xs py-1 px-2"><i class="fas fa-trash"></i></button>
                            </div>
                        </div>
                        <table class="min-w-full">
                             <thead>
                                <tr>
                                    <th class="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider pl-8">Keterangan</th>
                                    <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Debit</th>
                                    <th class="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Kredit</th>
                                </tr>
                            </thead>
                            <tbody>${tableRows}</tbody>
                        </table>
                    </div>
                `;
      container.innerHTML += groupHtml;
    });
  },
  renderBukuBesarTab() {
    const container = document.getElementById("bukuBesar-tab");
    container.innerHTML = `
                <section class="bg-white p-6 rounded-lg shadow-sm">
                    <h2 class="text-xl font-semibold mb-2">Buku Besar</h2>
                    <p class="text-sm text-gray-500 mb-4">Pilih sebuah akun dan kelompok untuk melihat riwayat lengkap transaksinya dan saldo akhirnya untuk periode <strong>${this.formatMonth(
                      this.state.currentMonth
                    )}</strong>.</p>
                    <div class="flex flex-wrap gap-4 mb-4 items-end bg-gray-50 p-4 rounded-md">
                        <div>
                            <label for="bb-kelompok-filter" class="block text-sm font-medium text-gray-700">Filter Kelompok</label>
                            <select id="bb-kelompok-filter" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm"></select>
                        </div>
                        <div>
                            <label for="bb-akun-select" class="block text-sm font-medium text-gray-700">Pilih Akun</label>
                            <select id="bb-akun-select" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm"></select>
                        </div>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="min-w-full divide-y divide-gray-200">
                            <thead class="bg-gray-50">
                                <tr>
                                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Keterangan</th>
                                    <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Debit</th>
                                    <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Kredit</th>
                                    <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Saldo</th>
                                </tr>
                            </thead>
                            <tbody id="bukuBesar-table-body" class="bg-white divide-y divide-gray-200"></tbody>
                        </table>
                    </div>
                </section>`;
    this.populateDropdowns();
    this.renderBukuBesar();
    document
      .getElementById("bb-akun-select")
      .addEventListener("change", () => this.renderBukuBesar());
    document
      .getElementById("bb-kelompok-filter")
      .addEventListener("change", () => this.renderBukuBesar());
  },
  renderBukuBesar() {
    const tbody = document.getElementById("bukuBesar-table-body");
    const akunName = document.getElementById("bb-akun-select").value;
    const kelompokFilter = document.getElementById("bb-kelompok-filter").value;
    tbody.innerHTML = "";
    if (!akunName) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-gray-500">Silakan pilih akun untuk ditampilkan.</td></tr>`;
      return;
    }
    const transactions = this.state.jurnals
      .filter(
        (j) =>
          j.akun === akunName &&
          (!kelompokFilter || j.kelompok === kelompokFilter)
      )
      .sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal) || a.id - b.id);
    if (transactions.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-gray-500">Tidak ada transaksi untuk filter ini.</td></tr>`;
      return;
    }
    let saldo = 0;
    transactions.forEach((trx) => {
      saldo += trx.debit - trx.kredit;
      tbody.innerHTML += `<tr><td class="px-6 py-4 whitespace-nowrap text-sm">${
        trx.tanggal
      }</td><td class="px-6 py-4 whitespace-nowrap text-sm">${
        trx.keterangan
      }</td><td class="px-6 py-4 whitespace-nowrap text-sm text-right">${this.formatCurrency(
        trx.debit
      )}</td><td class="px-6 py-4 whitespace-nowrap text-sm text-right">${this.formatCurrency(
        trx.kredit
      )}</td><td class="px-6 py-4 whitespace-nowrap text-sm font-semibold text-right">${this.formatCurrency(
        saldo
      )}</td></tr>`;
    });
  },
  renderLabaRugiTab() {
    const container = document.getElementById("labaRugi-tab");
    container.innerHTML = `
                 <section class="bg-white p-6 rounded-lg shadow-sm">
                    <h2 class="text-xl font-semibold mb-2">Laporan Laba Rugi</h2>
                    <p class="text-sm text-gray-500 mb-4">Laporan untuk periode <strong>${this.formatMonth(
                      this.state.currentMonth
                    )}</strong>. Gunakan filter untuk analisis yang lebih spesifik.</p>
                    <div class="flex flex-wrap gap-4 mb-6 items-end bg-gray-50 p-4 rounded-md">
                        <div>
                            <label for="lr-kelompok-filter" class="block text-sm font-medium text-gray-700">Filter Kelompok</label>
                            <select id="lr-kelompok-filter" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm"></select>
                        </div>
                        <div>
                            <label for="lr-start-date" class="block text-sm font-medium text-gray-700">Dari Tanggal</label>
                            <input type="date" id="lr-start-date" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm">
                        </div>
                        <div>
                            <label for="lr-end-date" class="block text-sm font-medium text-gray-700">Sampai Tanggal</label>
                            <input type="date" id="lr-end-date" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm">
                        </div>
                        <button onclick="app.renderLabaRugi()" class="py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700">Tampilkan</button>
                    </div>

                    <div id="labaRugi-container">
                        <button id="analyze-lr-btn" onclick="app.analyzeLabaRugi(event)" class="gemini-button mb-4 w-full sm:w-auto inline-flex items-center justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700">
                            <i class="fas fa-magic mr-2"></i>
                            <span class="btn-text">✨ Buat Analisis Laporan</span>
                            <i class="fas fa-spinner fa-spin"></i>
                        </button>
                        <div class="grid grid-cols-1 lg:grid-cols-5 gap-8">
                            <div id="labaRugi-content" class="lg:col-span-3"></div>
                            <div class="lg:col-span-2">
                                <h3 class="text-lg font-semibold text-center mb-2">Visualisasi Komposisi Beban</h3>
                                <div class="chart-container">
                                    <canvas id="bebanChart"></canvas>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>`;
    this.populateDropdowns();
    this.renderLabaRugi();
  },
  renderLabaRugi() {
    const container = document.getElementById("labaRugi-content");
    const kelompokFilter = document.getElementById("lr-kelompok-filter").value;
    const startDate = document.getElementById("lr-start-date").value;
    const endDate = document.getElementById("lr-end-date").value;
    const jurnals = this.state.jurnals.filter(
      (j) =>
        (!kelompokFilter || j.kelompok === kelompokFilter) &&
        (!startDate || !endDate
          ? true
          : j.tanggal >= startDate && j.tanggal <= endDate)
    );
    const pendapatanAkuns = this.state.settings.akuns.filter(
      (a) => a.type === "Pendapatan"
    );
    const bebanAkuns = this.state.settings.akuns.filter(
      (a) => a.type === "Beban"
    );
    const calcTotal = (akuns) =>
      akuns.reduce(
        (acc, curr) => ({
          ...acc,
          [curr.name]: jurnals
            .filter((j) => j.akun === curr.name)
            .reduce(
              (sum, j) =>
                sum +
                (curr.type === "Pendapatan"
                  ? j.kredit - j.debit
                  : j.debit - j.kredit),
              0
            ),
        }),
        {}
      );
    const pendapatanDetails = calcTotal(pendapatanAkuns);
    const bebanDetails = calcTotal(bebanAkuns);
    const totalPendapatan = Object.values(pendapatanDetails).reduce(
      (sum, val) => sum + val,
      0
    );
    const totalBeban = Object.values(bebanDetails).reduce(
      (sum, val) => sum + val,
      0
    );
    const labaBersih = totalPendapatan - totalBeban;
    let html = `<div class="space-y-6">`;
    const createSection = (title, details, total) => {
      let sectionHtml = `<div><h3 class="text-lg font-semibold border-b pb-2 mb-2">${title}</h3><dl class="space-y-1">`;
      Object.entries(details)
        .filter(([, val]) => val !== 0)
        .forEach(([akun, jumlah]) => {
          sectionHtml += `<div class="flex justify-between text-sm"><dt class="text-gray-600">${akun}</dt><dd>${this.formatCurrency(
            jumlah
          )}</dd></div>`;
        });
      sectionHtml += `</dl><div class="flex justify-between font-bold border-t pt-2 mt-2"><dt>Total ${title}</dt><dd>${this.formatCurrency(
        total
      )}</dd></div></div>`;
      return sectionHtml;
    };
    html += createSection("Pendapatan", pendapatanDetails, totalPendapatan);
    html += createSection("Beban", bebanDetails, totalBeban);
    html += `<div class="flex justify-between text-xl font-bold border-t-2 border-gray-900 pt-3 mt-4"><dt>LABA (RUGI) BERSIH</dt><dd class="${
      labaBersih >= 0 ? "text-green-600" : "text-red-600"
    }">${this.formatCurrency(labaBersih)}</dd></div></div>`;
    container.innerHTML = html;
    this.renderBebanChart(bebanDetails);
  },
  renderBebanChart(bebanDetails) {
    const ctx = document.getElementById("bebanChart").getContext("2d");
    const filteredBeban = Object.entries(bebanDetails).filter(
      ([, val]) => val > 0
    );
    const labels = filteredBeban.map(([key]) =>
      key.length > 16 ? key.substring(0, 16) + "..." : key
    );
    const data = filteredBeban.map(([, val]) => val);
    if (this.chartInstance) this.chartInstance.destroy();
    if (data.length === 0) {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.font = "16px Inter";
      ctx.fillStyle = "#6b7280";
      ctx.textAlign = "center";
      ctx.fillText(
        "Tidak ada data beban untuk ditampilkan.",
        ctx.canvas.width / 2,
        ctx.canvas.height / 2
      );
      return;
    }
    this.chartInstance = new Chart(ctx, {
      type: "pie",
      data: {
        labels,
        datasets: [
          {
            label: "Komposisi Beban",
            data,
            backgroundColor: [
              "#3b82f6",
              "#ef4444",
              "#f97316",
              "#84cc16",
              "#14b8a6",
              "#a855f7",
              "#ec4899",
            ],
            borderColor: "#ffffff",
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom" } },
      },
    });
  },
  renderPengaturanTab() {
    const container = document.getElementById("pengaturan-tab");
    container.innerHTML = `
                <section class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="bg-white p-6 rounded-lg shadow-sm">
                        <h3 class="text-lg font-semibold mb-2">Daftar Akun & Kelompok</h3>
                        <div class="space-y-6">
                            <div>
                                <h4 class="font-medium mb-2">Daftar Akun</h4>
                                <form id="add-akun-form" class="flex gap-2 mb-4">
                                    <input type="text" id="new-akun-name" placeholder="Nama Akun Baru" class="flex-grow block w-full rounded-md border-gray-300 shadow-sm" required>
                                    <select id="new-akun-tipe" class="rounded-md border-gray-300 shadow-sm">
                                        <option value="Aset">Aset</option><option value="Liabilitas">Liabilitas</option><option value="Ekuitas">Ekuitas</option><option value="Pendapatan">Pendapatan</option><option value="Beban">Beban</option>
                                    </select>
                                    <button type="submit" class="py-2 px-3 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"><i class="fas fa-plus"></i></button>
                                </form>
                                <ul id="akun-list" class="space-y-2 h-40 overflow-y-auto pr-2"></ul>
                            </div>
                            <div>
                                <h4 class="font-medium mb-2">Daftar Kelompok</h4>
                                <form id="add-kelompok-form" class="flex gap-2 mb-4">
                                    <input type="text" id="new-kelompok-name" placeholder="Nama Kelompok Baru" class="flex-grow block w-full rounded-md border-gray-300 shadow-sm" required>
                                    <button type="submit" class="py-2 px-3 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"><i class="fas fa-plus"></i></button>
                                </form>
                                <ul id="kelompok-list" class="space-y-2 h-40 overflow-y-auto pr-2"></ul>
                            </div>
                        </div>
                    </div>
                    <div class="bg-white p-6 rounded-lg shadow-sm">
                         <h3 class="text-lg font-semibold mb-2">Manajemen Data</h3>
                         <div class="mb-4 bg-gray-100 p-3 rounded-md text-center">
                            <p class="text-sm text-gray-600">Periode Data Aktif:</p>
                            <p class="font-bold text-gray-800">${this.formatMonth(
                              this.state.currentMonth
                            )}</p>
                         </div>
                         <div class="space-y-4">
                             <button onclick="app.saveDataForCurrentMonth()" class="w-full text-left flex items-center py-3 px-4 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50">
                                <i class="fas fa-save mr-3 text-lg text-blue-500"></i>
                                <div>
                                    <span>Simpan Data Bulan Ini</span>
                                    <span class="block text-xs text-gray-500">Simpan progres untuk periode aktif saat ini.</span>
                                </div>
                            </button>
                             <button onclick="app.showLoadModal()" class="w-full text-left flex items-center py-3 px-4 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50">
                                <i class="fas fa-folder-open mr-3 text-lg text-yellow-500"></i>
                                <div>
                                    <span>Muat Data Bulan Lain</span>
                                    <span class="block text-xs text-gray-500">Buka dan kelola data dari periode lain.</span>
                                </div>
                            </button>
                             <button onclick="app.generatePDF()" class="w-full text-left flex items-center py-3 px-4 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50">
                                <i class="fas fa-file-pdf mr-3 text-lg text-red-500"></i>
                                <div>
                                    <span>Download Laporan PDF</span>
                                    <span class="block text-xs text-gray-500">Buat file PDF untuk periode aktif saat ini.</span>
                                </div>
                            </button>
                            <div class="grid grid-cols-2 gap-2 pt-2 border-t mt-2">
                                <button onclick="app.importData()" class="w-full text-left flex items-center py-3 px-4 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50">
                                    <i class="fas fa-upload mr-3 text-lg text-green-500"></i>
                                    <div>
                                        <span>Impor Data</span>
                                        <span class="block text-xs text-gray-500">Muat data dari file.</span>
                                    </div>
                                </button>
                                <button onclick="app.exportData()" class="w-full text-left flex items-center py-3 px-4 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50">
                                    <i class="fas fa-download mr-3 text-lg text-indigo-500"></i>
                                    <div>
                                        <span>Ekspor Data</span>
                                        <span class="block text-xs text-gray-500">Simpan semua data ke file.</span>
                                    </div>
                                </button>
                            </div>
                            <button onclick="app.resetData()" class="w-full text-left flex items-center py-3 px-4 border border-red-200 text-red-700 text-sm font-medium rounded-md hover:bg-red-50">
                                <i class="fas fa-trash-alt mr-3 text-lg"></i>
                                <div>
                                    <span>Reset Data Bulan Ini</span>
                                    <span class="block text-xs text-gray-500">Hapus semua transaksi untuk periode aktif.</span>
                                </div>
                            </button>
                         </div>
                    </div>
                </section>`;
    this.renderPengaturan();
    document.getElementById("add-akun-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.addAkun();
    });
    document
      .getElementById("add-kelompok-form")
      .addEventListener("submit", (e) => {
        e.preventDefault();
        this.addKelompok();
      });
  },
  renderPengaturan() {
    const akunList = document.getElementById("akun-list");
    if (!akunList) return;
    akunList.innerHTML = "";
    this.state.settings.akuns
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((akun) => {
        akunList.innerHTML += `<li class="flex justify-between items-center bg-gray-50 p-2 rounded-md"><div>${akun.name}<span class="text-xs text-gray-500 ml-2 px-1.5 py-0.5 bg-gray-200 rounded-full">${akun.type}</span></div><button onclick="app.deleteAkun('${akun.name}')" class="text-gray-400 hover:text-red-500 text-xs"><i class="fas fa-times-circle"></i></button></li>`;
      });
    const kelompokList = document.getElementById("kelompok-list");
    kelompokList.innerHTML = "";
    this.state.settings.kelompoks.sort().forEach((k) => {
      kelompokList.innerHTML += `<li class="flex justify-between items-center bg-gray-50 p-2 rounded-md"><span>${k}</span><button onclick="app.deleteKelompok('${k}')" class="text-gray-400 hover:text-red-500 text-xs"><i class="fas fa-times-circle"></i></button></li>`;
    });
  },
  exportData() {
    const allData = {};
    // Loop melalui semua item di localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      // Hanya ambil data yang relevan dengan aplikasi ini
      if (key.startsWith("accountingApp_")) {
        allData[key] = localStorage.getItem(key);
      }
    }

    if (Object.keys(allData).length === 0) {
      this.showModal("Info", "Tidak ada data untuk diekspor.");
      return;
    }

    // Buat file JSON dari data yang dikumpulkan
    const dataStr = JSON.stringify(allData, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);

    // Buat link sementara untuk memicu unduhan
    const link = document.createElement("a");
    link.href = url;
    link.download = `data_akuntansi_backup_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.showModal("Sukses", "Semua data telah berhasil diekspor.");
  },

  importData() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target.result;
          const importedData = JSON.parse(content);

          this.showModal(
            "Konfirmasi Impor",
            `Anda akan mengimpor data dari file. Ini akan **MENGGANTI** semua data yang ada saat ini. Apakah Anda yakin?`,
            [
              {
                text: "Ya, Impor Sekarang",
                class: "bg-green-600 hover:bg-green-700",
                callback: () => {
                  // Hapus data lama sebelum mengimpor
                  Object.keys(localStorage).forEach((key) => {
                    if (key.startsWith("accountingApp_")) {
                      localStorage.removeItem(key);
                    }
                  });

                  // Masukkan data baru
                  Object.entries(importedData).forEach(([key, value]) => {
                    if (key.startsWith("accountingApp_")) {
                      localStorage.setItem(key, value);
                    }
                  });

                  this.closeModal();
                  // Muat ulang aplikasi untuk menampilkan data baru
                  window.location.reload();
                },
              },
              {
                text: "Batal",
                class: "bg-gray-600 hover:bg-gray-700",
                callback: () => this.closeModal(),
              },
            ]
          );
        } catch (error) {
          this.showModal(
            "Error",
            "Gagal membaca file. Pastikan file dalam format JSON yang benar."
          );
        }
      };
      reader.readAsText(file);
    };
    input.click();
  },
  // --- FUNGSI BARU BERAKHIR DI SINI ---
  async callGeminiAPI(prompt, buttonElement) {
    if (buttonElement) buttonElement.classList.add("loading");
    this.showModal(
      "✨ Analisis AI",
      `<div class="text-center"><i class="fas fa-spinner fa-spin text-2xl text-blue-500"></i><p class="mt-2">Menghubungi Gemini...</p></div>`
    );

    let chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
    const payload = { contents: chatHistory };
    const apiKey = "AIzaSyB4ALB7xbgeancB0hrufxnXN4LuzKUQw8U"; // API Key will be handled by the environment
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();

      if (
        result.candidates &&
        result.candidates.length > 0 &&
        result.candidates[0].content &&
        result.candidates[0].content.parts &&
        result.candidates[0].content.parts.length > 0
      ) {
        let text = result.candidates[0].content.parts[0].text;
        // Simple Markdown to HTML conversion
        text = text.replace(
          /\*\*(.*?)\*\*/g,
          '<strong class="font-semibold text-gray-900">$1</strong>'
        );
        text = text.replace(/\*(.*?)\*/g, "<li>$1</li>");
        text = text.replace(/\n/g, "<br>");
        text = `<ul>${text}</ul>`;

        this.showModal(
          "✨ Analisis AI",
          `<div class="gemini-response-content text-left space-y-2">${text}</div>`
        );
      } else {
        this.showModal(
          "Error",
          "Gagal mendapatkan respons dari AI. Struktur data tidak terduga."
        );
      }
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      this.showModal(
        "Error",
        "Gagal menghubungi AI. Silakan periksa koneksi internet Anda dan coba lagi."
      );
    } finally {
      if (buttonElement) buttonElement.classList.remove("loading");
    }
  },
  analyzeTransaction(event, noBukti) {
    const button = event.currentTarget;
    const entries = this.state.jurnals.filter((j) => j.noBukti === noBukti);
    if (entries.length === 0) return;

    let transactionDetails = entries
      .map(
        (e) =>
          `${e.akun}: ${
            e.debit > 0
              ? "Debit " + this.formatCurrency(e.debit)
              : "Kredit " + this.formatCurrency(e.kredit)
          }`
      )
      .join("\n");
    const prompt = `Anda adalah seorang akuntan ahli yang ramah. Analisis entri jurnal umum berikut untuk sebuah bisnis kecil di Indonesia. Jelaskan dalam bahasa Indonesia yang sederhana apa arti transaksi ini dari sudut pandang bisnis. Berikan penjelasan dalam format poin-poin ringkas. Transaksi:\n${transactionDetails}`;

    this.callGeminiAPI(prompt, button);
  },
  analyzeLabaRugi(event) {
    const button = event.currentTarget;
    const kelompokFilter = document.getElementById("lr-kelompok-filter").value;
    const startDate = document.getElementById("lr-start-date").value;
    const endDate = document.getElementById("lr-end-date").value;
    const jurnals = this.state.jurnals.filter(
      (j) =>
        (!kelompokFilter || j.kelompok === kelompokFilter) &&
        (!startDate || !endDate
          ? true
          : j.tanggal >= startDate && j.tanggal <= endDate)
    );
    if (jurnals.length === 0) {
      this.showModal(
        "Info",
        "Tidak ada data untuk dianalisis pada periode atau kelompok yang dipilih."
      );
      return;
    }
    const pendapatanAkuns = this.state.settings.akuns.filter(
      (a) => a.type === "Pendapatan"
    );
    const bebanAkuns = this.state.settings.akuns.filter(
      (a) => a.type === "Beban"
    );
    const calcTotal = (akuns) =>
      akuns.reduce(
        (acc, curr) => ({
          ...acc,
          [curr.name]: jurnals
            .filter((j) => j.akun === curr.name)
            .reduce(
              (sum, j) =>
                sum +
                (curr.type === "Pendapatan"
                  ? j.kredit - j.debit
                  : j.debit - j.kredit),
              0
            ),
        }),
        {}
      );
    const pendapatanDetails = calcTotal(pendapatanAkuns);
    const bebanDetails = calcTotal(bebanAkuns);
    const totalPendapatan = Object.values(pendapatanDetails).reduce(
      (sum, val) => sum + val,
      0
    );
    const totalBeban = Object.values(bebanDetails).reduce(
      (sum, val) => sum + val,
      0
    );
    const labaBersih = totalPendapatan - totalBeban;

    const bebanTerbesar = Object.entries(bebanDetails)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([key, val]) => `${key}: ${this.formatCurrency(val)}`)
      .join(", ");

    const prompt = `Anda adalah seorang analis keuangan yang ramah. Berikan ringkasan singkat dan analisis mengenai laporan laba rugi berikut untuk sebuah bisnis kecil di Indonesia. Fokus pada poin-poin penting dalam format poin-poin yang mudah dibaca. Data Laporan: Total Pendapatan: ${this.formatCurrency(
      totalPendapatan
    )}, Total Beban: ${this.formatCurrency(
      totalBeban
    )}, Laba/Rugi Bersih: ${this.formatCurrency(
      labaBersih
    )}. Komposisi beban terbesar adalah ${bebanTerbesar || "tidak ada"}.`;

    this.callGeminiAPI(prompt, button);
  },
  async generatePDF() {
    this.showModal(
      "Info",
      '<div class="text-center"><i class="fas fa-spinner fa-spin text-2xl text-blue-500"></i><p class="mt-2">Mempersiapkan PDF canggih Anda...</p></div>'
    );

    await new Promise((resolve) => setTimeout(resolve, 100));

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const jurnals = this.state.jurnals;

    // --- 1. Data Preparation ---
    const pendapatanAkuns = this.state.settings.akuns.filter(
      (a) => a.type === "Pendapatan"
    );
    const bebanAkuns = this.state.settings.akuns.filter(
      (a) => a.type === "Beban"
    );
    const calcTotal = (akuns, jurnals) =>
      akuns.reduce(
        (acc, curr) => ({
          ...acc,
          [curr.name]: jurnals
            .filter((j) => j.akun === curr.name)
            .reduce(
              (sum, j) =>
                sum +
                (curr.type === "Pendapatan"
                  ? j.kredit - j.debit
                  : j.debit - j.kredit),
              0
            ),
        }),
        {}
      );

    const pendapatanDetails = calcTotal(pendapatanAkuns, jurnals);
    const bebanDetails = calcTotal(bebanAkuns, jurnals);
    const totalPendapatan = Object.values(pendapatanDetails).reduce(
      (sum, val) => sum + val,
      0
    );
    const totalBeban = Object.values(bebanDetails).reduce(
      (sum, val) => sum + val,
      0
    );
    const labaBersih = totalPendapatan - totalBeban;

    const monthlyData = jurnals.reduce((acc, j) => {
      const month = j.tanggal.substring(0, 7); // YYYY-MM
      if (!acc[month]) {
        acc[month] = { pendapatan: 0, beban: 0 };
      }
      if (pendapatanAkuns.map((a) => a.name).includes(j.akun)) {
        acc[month].pendapatan += j.kredit - j.debit;
      }
      if (bebanAkuns.map((a) => a.name).includes(j.akun)) {
        acc[month].beban += j.debit - j.kredit;
      }
      return acc;
    }, {});

    const sortedMonths = Object.keys(monthlyData).sort();
    const chartLabels = sortedMonths.map((m) =>
      new Date(m + "-02").toLocaleString("id-ID", {
        month: "short",
        year: "2-digit",
      })
    );
    const chartData = sortedMonths.map(
      (m) => monthlyData[m].pendapatan - monthlyData[m].beban
    );

    // --- 2. Render Charts to Images ---
    let lineChartImage = null;
    if (chartData.length > 0) {
      const ctx = document.getElementById("pdf-chart").getContext("2d");
      const pdfChart = new Chart(ctx, {
        type: "line",
        data: {
          labels: chartLabels,
          datasets: [
            {
              label: "Laba (Rugi) Bersih",
              data: chartData,
              borderColor: "#3b82f6",
              backgroundColor: "rgba(59, 130, 246, 0.1)",
              fill: true,
              tension: 0.1,
            },
          ],
        },
        options: {
          animation: false,
          plugins: { legend: { display: false } },
          scales: {
            y: {
              ticks: { callback: (value) => this.formatCurrency(value) },
            },
          },
        },
      });
      await new Promise((resolve) => setTimeout(resolve, 50));
      lineChartImage = pdfChart.toBase64Image();
      pdfChart.destroy();
    }

    let pieChartImage = null;
    const filteredBeban = Object.entries(bebanDetails).filter(
      ([, val]) => val > 0
    );
    const pieChartColors = [
      "#3b82f6",
      "#ef4444",
      "#f97316",
      "#84cc16",
      "#14b8a6",
      "#a855f7",
      "#ec4899",
    ];

    if (filteredBeban.length > 0) {
      const pieCtx = document.getElementById("pdf-pie-chart").getContext("2d");
      const pdfPieChart = new Chart(pieCtx, {
        type: "pie",
        data: {
          labels: filteredBeban.map(([key]) => key),
          datasets: [
            {
              data: filteredBeban.map(([, val]) => val),
              backgroundColor: pieChartColors,
              borderColor: "#ffffff",
              borderWidth: 2,
            },
          ],
        },
        options: {
          animation: false,
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: {
              display: false,
            },
          },
        },
      });
      await new Promise((resolve) => setTimeout(resolve, 50));
      pieChartImage = pdfPieChart.toBase64Image();
      pdfPieChart.destroy();
    }

    // --- 3. Build PDF Document ---
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Laporan Keuangan Komprehensif", 105, 22, {
      align: "center",
    });
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`Periode: ${this.formatMonth(this.state.currentMonth)}`, 105, 30, {
      align: "center",
    });

    let lastY = 40;

    // --- Laba Rugi Summary Section ---
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Ringkasan Laba Rugi", 14, lastY);
    const labaRugiBody = [
      ["Total Pendapatan", this.formatCurrency(totalPendapatan)],
      ["Total Beban", this.formatCurrency(totalBeban)],
      [
        {
          content: "Laba (Rugi) Bersih",
          styles: { fontStyle: "bold" },
        },
        {
          content: this.formatCurrency(labaBersih),
          styles: { fontStyle: "bold" },
        },
      ],
    ];

    doc.autoTable({
      startY: lastY + 5,
      body: labaRugiBody,
      theme: "plain",
      styles: { fontSize: 10 },
      columnStyles: { 1: { halign: "right" } },
    });

    lastY = doc.autoTable.previous.finalY + 15;

    // --- Charts Section ---
    if (lineChartImage) {
      if (lastY + 105 > 280) {
        doc.addPage();
        lastY = 22;
      }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Diagram Tren Laba (Rugi) Bersih Bulanan", 14, lastY);
      doc.addImage(lineChartImage, "PNG", 14, lastY + 5, 180, 90);
      lastY += 105;
    }

    if (pieChartImage) {
      if (lastY + 115 > 280) {
        doc.addPage();
        lastY = 22;
      }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Visualisasi Komposisi Beban", 14, lastY);
      lastY += 5;

      doc.addImage(pieChartImage, "PNG", 14, lastY, 100, 100);

      let legendY = lastY + 105;
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      filteredBeban.forEach(([key], index) => {
        if (legendY > 280) {
          doc.addPage();
          legendY = 22;
        }
        const color = pieChartColors[index % pieChartColors.length];
        doc.setFillColor(color);
        doc.rect(14, legendY, 3, 3, "F");
        doc.text(`${key}`, 20, legendY + 2.5);
        legendY += 6;
      });

      lastY = legendY + 5;

      if (lastY > 250) {
        doc.addPage();
        lastY = 22;
      }
      const bebanBody = filteredBeban.map(([key, value]) => [
        key,
        this.formatCurrency(value),
      ]);
      bebanBody.push([
        { content: "Total Beban", styles: { fontStyle: "bold" } },
        {
          content: this.formatCurrency(totalBeban),
          styles: { fontStyle: "bold" },
        },
      ]);

      doc.autoTable({
        startY: lastY,
        head: [["Rincian Kategori Beban", "Jumlah"]],
        body: bebanBody,
        theme: "striped",
        headStyles: { fillColor: "#374151" },
      });

      lastY = doc.autoTable.previous.finalY + 15;
    }

    // --- Journal Table ---
    doc.addPage();
    let journalY = 22;
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Rincian Jurnal Umum", 14, journalY);

    const journalBody = [];
    const groupedJurnals = jurnals.reduce((acc, j) => {
      (acc[j.noBukti] = acc[j.noBukti] || []).push(j);
      return acc;
    }, {});

    Object.values(groupedJurnals)
      .sort((a, b) => new Date(b[0].tanggal) - new Date(a[0].tanggal))
      .forEach((entries) => {
        const firstEntry = entries[0];
        journalBody.push([
          {
            content: `Tanggal: ${firstEntry.tanggal} | No: ${
              firstEntry.noBukti
            } | Kelompok: ${firstEntry.kelompok || "Lainnya"}`,
            colSpan: 3,
            styles: {
              fontStyle: "bold",
              fillColor: "#e8f0fe",
              textColor: "#1e3a8a",
            },
          },
        ]);
        entries.forEach((entry) => {
          if (entry.debit > 0 || entry.kredit > 0) {
            let akunCell;
            if (entry.kredit > 0) {
              akunCell = `    ${entry.akun}\n    (${entry.keterangan})`;
            } else {
              akunCell = `${entry.akun}\n(${entry.keterangan})`;
            }
            journalBody.push([
              akunCell,
              entry.debit ? this.formatCurrency(entry.debit) : "",
              entry.kredit ? this.formatCurrency(entry.kredit) : "",
            ]);
          }
        });
      });

    doc.autoTable({
      startY: journalY + 5,
      head: [["Akun & Keterangan", "Debit", "Kredit"]],
      body: journalBody,
      theme: "grid",
      headStyles: {
        fillColor: "#1e40af",
        textColor: "#ffffff",
        fontStyle: "bold",
      },
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
      },
      didDrawCell: (data) => {
        if (data.cell && data.cell.raw && data.cell.raw.colSpan === 3) {
          doc.setFontSize(9);
          doc.setTextColor(100);
        }
      },
    });

    doc.save(`Laporan_Keuangan_${this.state.currentMonth}.pdf`);
    this.closeModal();
  },
  formatCurrency(value) {
    if (isNaN(parseFloat(value))) return "";
    return `Rp ${parseFloat(value).toLocaleString("id-ID")}`;
  },
  formatMonth(monthString) {
    // YYYY-MM
    const date = new Date(monthString + "-02"); // Use day 02 to avoid timezone issues
    return date.toLocaleString("id-ID", {
      month: "long",
      year: "numeric",
    });
  },
  showLoadModal() {
    const today = new Date().toISOString().slice(0, 7);
    const body = `
                <p class="text-sm text-gray-600 mb-4">Pilih tahun dan bulan data yang ingin Anda muat. Perubahan yang belum disimpan pada periode saat ini akan hilang.</p>
                <input type="month" id="month-selector" class="w-full p-2 border rounded-md" value="${today}">
            `;
    const actions = [
      {
        text: "Muat Data",
        class: "bg-blue-600 hover:bg-blue-700",
        callback: () => {
          const selectedMonth = document.getElementById("month-selector").value;
          if (selectedMonth) {
            this.loadData(selectedMonth);
            this.renderAll();
            this.closeModal();
            this.showModal(
              "Sukses",
              `Berhasil memuat data untuk periode ${this.formatMonth(
                selectedMonth
              )}.`
            );
          }
        },
      },
      {
        text: "Batal",
        class: "bg-gray-600 hover:bg-gray-700",
        callback: () => this.closeModal(),
      },
    ];
    this.showModal("Muat Data Periode", body, actions);
  },
  showModal(title, message, actions = []) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = message;
    const actionsContainer = document.getElementById("modal-actions");
    actionsContainer.innerHTML = "";

    if (actions.length === 0) {
      actions.push({
        text: "Tutup",
        class: "bg-blue-600 hover:bg-blue-700",
        callback: () => this.closeModal(),
      });
    }

    actions.forEach((action) => {
      const button = document.createElement("button");
      button.textContent = action.text;
      button.className = `py-2 px-4 text-white rounded-md text-sm font-medium ${action.class}`;
      button.onclick = action.callback;
      actionsContainer.appendChild(button);
    });

    document.getElementById("modal").classList.remove("hidden");
  },
  closeModal() {
    document.getElementById("modal").classList.add("hidden");
  },
};
window.onload = () => app.init();
