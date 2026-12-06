/**
 * Quản lý tương tác kê đơn thuốc và tích hợp Data Mining gợi ý kết hợp thuốc (Co-prescription)
 */
document.addEventListener('DOMContentLoaded', function () {
    const medicineSelect = document.getElementById('medicineSelect');
    const addDrugBtn = document.getElementById('addDrugBtn');
    const prescriptionTableBody = document.getElementById('prescriptionTableBody');
    const emptyRow = document.getElementById('emptyRow');
    const recommendationSpinner = document.getElementById('recommendationSpinner');
    const recommendationList = document.getElementById('recommendationList');
    const noRecommendationText = document.getElementById('noRecommendationText');
    const selectedCountBadge = document.getElementById('selectedCountBadge');

    let currentSelectedMeds = new Map(); // id -> {name, dosage, frequency, duration, instructions}

    // Preview gợi ý ngay khi bác sĩ chọn thuốc từ dropdown (trước khi bấm Thêm Thuốc)
    if (medicineSelect) {
        medicineSelect.addEventListener('change', function () {
            const medId = this.value;
            if (!medId) {
                // Nếu không chọn gì, hiển thị lại gợi ý theo đơn hiện tại
                fetchRecommendations();
                return;
            }
            // Gọi API xem trước gợi ý cho thuốc đang được chọn (kết hợp với thuốc đã có trong đơn)
            const selectedOption = this.options[this.selectedIndex];
            const previewName = selectedOption.getAttribute('data-generic') || selectedOption.text;
            previewRecommendationsForSelected(medId, previewName);
        });
    }

    if (addDrugBtn) {
        addDrugBtn.addEventListener('click', function () {
            const medId = medicineSelect.value;
            if (!medId) {
                alert('Vui lòng chọn một loại thuốc từ danh mục!');
                return;
            }

            const selectedOption = medicineSelect.options[medicineSelect.selectedIndex];
            const genericName = selectedOption.getAttribute('data-generic') || selectedOption.text;
            const dosage = document.getElementById('inputDosage').value.trim() || '1 viên';
            const frequency = document.getElementById('inputFrequency').value.trim() || '1 lần/ngày (sáng)';
            const duration = document.getElementById('inputDuration').value.trim() || 7;
            const instructions = document.getElementById('inputInstructions').value.trim() || 'Uống sau bữa ăn no';

            addMedicineToPrescription(medId, genericName, dosage, frequency, duration, instructions);
        });
    }

    function updateCountBadge() {
        if (selectedCountBadge) {
            const count = currentSelectedMeds.size;
            selectedCountBadge.textContent = `${count} thuốc`;
            if (count > 0) {
                selectedCountBadge.className = 'badge bg-primary-subtle text-primary border';
            } else {
                selectedCountBadge.className = 'badge bg-light text-muted border';
            }
        }
    }

    function addMedicineToPrescription(medId, name, dosage, frequency, duration, instructions) {
        if (currentSelectedMeds.has(medId.toString())) {
            alert('Thuốc này đã có trong đơn kê!');
            return;
        }

        currentSelectedMeds.set(medId.toString(), {
            id: medId,
            name: name,
            dosage: dosage,
            frequency: frequency,
            duration: duration,
            instructions: instructions
        });

        renderPrescriptionTable();
        fetchRecommendations();
    }

    function removeMedicine(medId) {
        currentSelectedMeds.delete(medId.toString());
        renderPrescriptionTable();
        fetchRecommendations();
    }

    function renderPrescriptionTable() {
        prescriptionTableBody.innerHTML = '';

        if (currentSelectedMeds.size === 0) {
            prescriptionTableBody.appendChild(emptyRow);
            updateCountBadge();
            return;
        }

        let index = 1;
        currentSelectedMeds.forEach((item, id) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="text-center font-monospace small text-muted">${index++}</td>
                <td>
                    <div class="fw-bold text-dark">${escapeHtml(item.name)}</div>
                    <input type="hidden" name="medicineIds" value="${id}">
                </td>
                <td>
                    <input type="text" name="dosages" class="form-control form-control-sm" value="${escapeHtml(item.dosage)}" required>
                </td>
                <td>
                    <input type="text" name="frequencies" class="form-control form-control-sm" value="${escapeHtml(item.frequency)}" required>
                </td>
                <td class="text-center">
                    <input type="number" name="durations" class="form-control form-control-sm text-center font-monospace" value="${item.duration}" min="1" max="90" required>
                </td>
                <td>
                    <input type="text" name="instructions" class="form-control form-control-sm" value="${escapeHtml(item.instructions)}">
                </td>
                <td class="text-center">
                    <button type="button" class="btn btn-sm btn-outline-danger p-1 px-2 remove-btn" data-id="${id}" title="Xóa thuốc khỏi đơn">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            `;
            prescriptionTableBody.appendChild(tr);
        });

        updateCountBadge();

        // Gắn sự kiện xóa
        document.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const idToRemove = this.getAttribute('data-id');
                removeMedicine(idToRemove);
            });
        });
    }

    /**
     * Xem trước gợi ý cho thuốc đang được chọn trong dropdown (chưa thêm vào đơn)
     * Kết hợp với các thuốc đã có trong đơn để tìm luật đa tiền đề (Tier-1)
     */
    function previewRecommendationsForSelected(selectedMedId, selectedMedName) {
        recommendationSpinner.classList.remove('d-none');
        noRecommendationText.classList.add('d-none');

        // Tạo tập ID bao gồm thuốc đang chọn + các thuốc đã có trong đơn
        const allIds = new Set(currentSelectedMeds.keys());
        allIds.add(selectedMedId.toString());
        const medicineIds = Array.from(allIds).join(',');

        fetch(`/api/recommendations/drugs?drugIds=${medicineIds}&topN=5`)
            .then(res => res.json())
            .then(data => {
                recommendationSpinner.classList.add('d-none');
                // Lọc ra các gợi ý chưa có trong đơn và không phải chính thuốc đang chọn
                const filtered = (data || []).filter(rec =>
                    rec.medicineId && rec.medicineId.toString() !== selectedMedId.toString()
                    && !currentSelectedMeds.has(rec.medicineId.toString())
                );

                if (filtered.length > 0) {
                    // Thêm nhãn xem trước nếu chưa có trong đơn
                    const previewBanner = document.createElement('div');
                    previewBanner.className = 'alert alert-info py-1 px-2 mb-2 small d-flex align-items-center gap-2';
                    previewBanner.id = 'previewBanner';
                    previewBanner.innerHTML = `<i class="fas fa-eye"></i> Xem trước gợi ý khi chọn <strong>${escapeHtml(selectedMedName)}</strong> — Bấm <strong>"Thêm Thuốc"</strong> để áp dụng`;
                    recommendationList.innerHTML = '';
                    recommendationList.appendChild(previewBanner);
                    renderRecommendations(filtered, true);
                } else {
                    renderRecommendations([]);
                }
            })
            .catch(err => {
                recommendationSpinner.classList.add('d-none');
                console.error('Lỗi xem trước gợi ý:', err);
            });
    }

    /**
     * Gọi API Data Mining để tìm các luật kết hợp phù hợp với đơn thuốc hiện tại
     */
    function fetchRecommendations() {
        if (currentSelectedMeds.size === 0) {
            recommendationList.innerHTML = '';
            noRecommendationText.classList.remove('d-none');
            return;
        }

        recommendationSpinner.classList.remove('d-none');
        noRecommendationText.classList.add('d-none');

        const medicineIds = Array.from(currentSelectedMeds.keys()).join(',');

        fetch(`/api/recommendations/drugs?drugIds=${medicineIds}&topN=4`)
            .then(res => res.json())
            .then(data => {
                recommendationSpinner.classList.add('d-none');
                renderRecommendations(data);
            })
            .catch(err => {
                recommendationSpinner.classList.add('d-none');
                console.error('Lỗi khi tải gợi ý luật kết hợp:', err);
            });
    }

    function renderRecommendations(recommendations, isPreview) {
        if (!isPreview) {
            recommendationList.innerHTML = '';
        }

        if (!recommendations || recommendations.length === 0) {
            if (!isPreview) noRecommendationText.classList.remove('d-none');
            return;
        }

        noRecommendationText.classList.add('d-none');

        recommendations.forEach(rec => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'recommendation-item';

            let ddiBadge = '';
            if (rec.interactionStatus === 'KNOWN') {
                let severityClass = 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
                let icon = 'fa-exclamation-circle';
                if (rec.interactionSeverity === 'Major') {
                    severityClass = 'bg-danger-subtle text-danger border border-danger-subtle';
                    icon = 'fa-radiation';
                } else if (rec.interactionSeverity === 'Minor') {
                    severityClass = 'bg-info-subtle text-info border border-info-subtle';
                    icon = 'fa-info-circle';
                }
                ddiBadge = `<span class="badge ${severityClass} badge-chip" title="${escapeHtml(rec.interactionDescription || '')}">
                    <i class="fas ${icon}"></i> DDI: ${escapeHtml(rec.interactionSeverity || 'Known')}
                </span>`;
            } else if (rec.interactionStatus === 'NOT FOUND') {
                ddiBadge = `<span class="badge bg-success-subtle text-success border border-success-subtle badge-chip" title="Không phát hiện cảnh báo tương tác trong DDI Knowledge Base">
                    <i class="fas fa-check-circle"></i> DDI: An toàn
                </span>`;
            }

            itemDiv.innerHTML = `
                <div class="d-flex justify-content-between align-items-start gap-2">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center flex-wrap gap-2 mb-2">
                            <span class="badge bg-primary text-white badge-chip fs-6 px-2 py-1">
                                <i class="fas fa-pills me-1"></i> ${escapeHtml(rec.drug)}
                            </span>
                            <span class="badge badge-support">Support: ${(rec.support * 100).toFixed(1)}%</span>
                            <span class="badge badge-confidence">Conf: ${(rec.confidence * 100).toFixed(1)}%</span>
                            <span class="badge badge-lift">Lift: ${rec.lift.toFixed(2)}</span>
                            ${ddiBadge}
                        </div>
                        <div class="text-muted small">
                            <i class="fas fa-network-wired text-primary me-1"></i> Luật liên quan: 
                            <code class="bg-light px-1 py-0.5 rounded border">{${escapeHtml(rec.matchingAntecedent)}} &rarr; {${escapeHtml(rec.drug)}}</code>
                        </div>
                        ${rec.interactionStatus === 'KNOWN' && rec.interactionDescription ? `
                            <div class="mt-2 p-2 rounded small bg-warning-subtle text-dark border border-warning-subtle d-flex align-items-start gap-2">
                                <i class="fas fa-exclamation-triangle text-warning-emphasis mt-1 flex-shrink-0"></i>
                                <div><strong>Cảnh báo DDI:</strong> ${escapeHtml(rec.interactionDescription)}</div>
                            </div>
                        ` : ''}
                    </div>
                    <div class="d-flex gap-1 flex-column flex-sm-row flex-shrink-0">
                        ${rec.medicineId ? `
                            <button type="button" class="btn btn-sm btn-success add-recommended-btn py-1 px-2"
                                data-id="${rec.medicineId}"
                                data-name="${escapeHtml(rec.drug)}"
                                title="Thêm thuốc này vào đơn hiện tại">
                                <i class="fas fa-plus me-1"></i> Thêm
                            </button>
                        ` : `
                            <span class="badge bg-secondary mb-1">Chưa có mã</span>
                        `}
                        <button type="button" class="btn btn-sm btn-outline-secondary dismiss-recommended-btn py-1 px-2" title="Bỏ qua gợi ý này">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            `;
            recommendationList.appendChild(itemDiv);
        });

        // Gắn sự kiện thêm thuốc gợi ý vào đơn
        document.querySelectorAll('.add-recommended-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const recId = this.getAttribute('data-id');
                const recName = this.getAttribute('data-name');
                addMedicineToPrescription(recId, recName, '1 viên', '1 lần/ngày (sáng)', 7, 'Uống sau bữa ăn no');
            });
        });

        // Gắn sự kiện Bỏ qua gợi ý
        document.querySelectorAll('.dismiss-recommended-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const itemDiv = this.closest('.recommendation-item');
                if (itemDiv) {
                    itemDiv.style.opacity = '0.3';
                    itemDiv.style.transform = 'scale(0.96)';
                    itemDiv.style.transition = 'all 0.25s ease';
                    setTimeout(() => {
                        itemDiv.remove();
                        if (recommendationList.children.length === 0) {
                            noRecommendationText.classList.remove('d-none');
                        }
                    }, 250);
                }
            });
        });
    }

    function escapeHtml(text) {
        if (!text) return '';
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});
