import React, { useState, useEffect, useMemo, useRef } from 'react';
import jsPDF from 'jspdf';
import { Info } from 'lucide-react';
import { CHECKLIST_CATEGORIES_VTR, CHECKLIST_CATEGORIES_MOTO, MANDATORY_PHOTOS } from '../constants/checklist';
import { DECLARACAO_SEM_ALTERACAO } from '../constants/appConstants';
import { getTodayFortalezaStr, formatDateTimeBR, getNowFortaleza } from '../utils/dateUtils';

export default function PrintView({ data, onClose }) 
{
    const [generatingPdf, setGeneratingPdf] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [pdfReady, setPdfReady] = useState(false);
  
    const payload = data || {};
    const type = payload.type || 'checklist';
    const docData = payload.data ?? null;
    const filters = payload.filters || {};
    const frotaData = payload.frotaData || [];
  
    const isChecklist = type === 'checklist';
    const isOcorrencia = type === 'ocorrencia';
    const isResumoOcorrencias = type === 'resumo_ocorrencias';
    const isPanorama = type === 'panorama';
    const isOficina = type === 'oficina';
  
    const PM_LOGO_URL = "https://lh3.googleusercontent.com/d/1_hSRAwV3OjYmS4jmEwfZAQZm1JHcBJnd";
    const ESTADO_LOGO_URL = "https://lh3.googleusercontent.com/d/1VRNyzDP_rrz6JxZRVVDa-ER_PUgnAbx1";
  
    const COLORS = {
      navy: [31, 41, 55],
      navyText: [17, 24, 39],
      softGray: [243, 244, 246],
      lineGray: [148, 163, 184],
      labelGray: [100, 116, 139],
      ok: [22, 163, 74],
      change: [220, 38, 38],
      blue: [29, 78, 216],
      redBar: [153, 27, 27],
      indigo: [67, 56, 202],
      black: [0, 0, 0],
      white: [255, 255, 255],
    };
  
    const safeText = (value) => {
      if (value === null || value === undefined || value === '') return '-';
      if (Array.isArray(value)) return value.map(v => safeText(v)).join(' | ');
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value);
    };
  
    const sanitizeFileName = (value = '') =>
      String(value || 'documento')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/\s+/g, '_')
        .toLowerCase();
  
    const getTitle = () => {
      if (isOcorrencia) return 'Relatório de Ocorrência Policial';
      if (isPanorama) return 'Panorama Gerencial da Frota';
      if (isOficina) return 'Relatório de Manutenção / Oficina';
      if (isResumoOcorrencias) return 'Resumo de Ocorrências Policiais';
      return 'Entrada de Serviço';
    };
  
    const getPdfFileName = () => {
      const baseDate =
        (!Array.isArray(docData) && (docData?.date || docData?.dataRegistro || docData?.dataOcorrencia)) ||
        getTodayFortalezaStr();
  
      return `${sanitizeFileName(getTitle())}_${sanitizeFileName(baseDate)}.pdf`;
    };
  
    const getServicePrefixo = (servico = {}) => {
      if (servico?.modalidade === 'MOTOPATRULHAMENTO' && servico?.motosEquipe) {
        const prefixes = Object.values(servico.motosEquipe).map(m => m?.prefixo).filter(Boolean);
        if (prefixes.length) return prefixes.join(' / ');
      }
      return servico?.prefixo || servico?.modalidade || '-';
    };
  
    const toDataUrl = async (src) => {
      if (!src) return null;
      if (String(src).startsWith('data:')) return src;
  
      try {
        const response = await fetch(src);
        const blob = await response.blob();
  
        return await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (error) {
        console.error('Erro ao converter imagem para dataURL:', error);
        return null;
      }
    };
  
    const checklistImages = useMemo(() => {
      if (!isChecklist || !docData) return [];
      const images = [];
  
      if (docData?.fotos && typeof docData.fotos === 'object') {
        Object.entries(docData.fotos).forEach(([label, foto]) => {
          if (!foto) return;
          if (typeof foto === 'string') images.push({ label, src: foto });
          else if (foto?.url) images.push({ label, src: foto.url });
        });
      }
  
      if (docData?.itens && typeof docData.itens === 'object') {
        Object.entries(docData.itens).forEach(([itemName, itemData]) => {
          const anexos = Array.isArray(itemData?.anexos) ? itemData.anexos : [];
          anexos.forEach((anexo, idx) => {
            if (!anexo) return;
            if (typeof anexo === 'string') images.push({ label: `${itemName} (${idx + 1})`, src: anexo });
            else if (anexo?.url) images.push({ label: `${itemName} (${idx + 1})`, src: anexo.url });
          });
        });
      }
  
      return images;
    }, [isChecklist, docData]);
  
    const qtdAvarias = !Array.isArray(docData) && docData?.itens
      ? Object.values(docData.itens).filter(it => it?.status === 'Alterado').length
      : 0;
  
    const categoriasPrint = !Array.isArray(docData) && docData?.modalidade === 'MOTOPATRULHAMENTO'
      ? CHECKLIST_CATEGORIES_MOTO
      : CHECKLIST_CATEGORIES_VTR;
  
    const addHeader = async (pdf) => {
      const pageWidth = pdf.internal.pageSize.getWidth();
  
      try {
        const pmLogo = await toDataUrl(PM_LOGO_URL);
        const estadoLogo = await toDataUrl(ESTADO_LOGO_URL);
  
        if (pmLogo) pdf.addImage(pmLogo, 'PNG', 50, 8, 12, 16);
        if (estadoLogo) pdf.addImage(estadoLogo, 'PNG', 112, 8, 14, 16);
      } catch (error) {
        console.error('Erro ao carregar logos do cabeçalho:', error);
      }
  
      pdf.setTextColor(...COLORS.black);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.8);
      pdf.text('POLÍCIA', 66, 13);
      pdf.text('MILITAR', 66, 17.5);
      pdf.text('DO CEARÁ', 66, 22);
  
      pdf.setFontSize(5.8);
      pdf.text('"RAÇA DE FORTES, POVO DE BRAVOS"', 78, 27, { align: 'center' });
  
      pdf.setTextColor(30, 70, 90);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11.5);
      pdf.text('CEARÁ', 128, 14.5);
  
      pdf.setFontSize(5.8);
      pdf.text('GOVERNO DO ESTADO', 128, 19);
      pdf.text('SECRETARIA DA SEGURANÇA', 128, 22);
      pdf.text('PÚBLICA E DEFESA SOCIAL', 128, 25);
  
      pdf.setFillColor(...COLORS.navy);
      pdf.roundedRect(72, 32, 60, 8.8, 1.5, 1.5, 'F');
      pdf.setTextColor(...COLORS.white);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.1);
      pdf.text(getTitle().toUpperCase(), pageWidth / 2, 37.4, { align: 'center' });
  
      pdf.setDrawColor(...COLORS.lineGray);
      pdf.setLineWidth(0.4);
      pdf.line(10, 46, pageWidth - 10, 46);
  
      pdf.setTextColor(...COLORS.black);
    };
  
    const makeWriter = (pdf) => {
      const pageHeight = pdf.internal.pageSize.getHeight();
      let y = 53;
  
      const ensureSpace = async (needed = 6, resetY = 53) => {
        if (y + needed > pageHeight - 14) {
          pdf.addPage();
          await addHeader(pdf);
          y = resetY;
        }
      };
  
      const blank = (space = 3) => { y += space; };
      const setY = (value) => { y = value; };
      const getY = () => y;
  
      const writeLine = async (text = '', options = {}) => {
        const {
          bold = false,
          size = 9,
          color = COLORS.black,
          x = 10,
          maxWidth = 190,
          align = 'left',
        } = options;
  
        pdf.setFont('helvetica', bold ? 'bold' : 'normal');
        pdf.setFontSize(size);
        pdf.setTextColor(...color);
  
        const lines = pdf.splitTextToSize(safeText(text), maxWidth);
        for (const line of lines) {
          await ensureSpace(size <= 8 ? 4.0 : 4.8);
          pdf.text(line, x, y, { align });
          y += size <= 8 ? 3.9 : 4.5;
        }
  
        pdf.setTextColor(...COLORS.black);
      };
  
      const writeInfoGrid = async (items = [], columns = 4) => {
        const pageWidth = pdf.internal.pageSize.getWidth();
        const boxX = 10;
        const boxW = pageWidth - 20;
        const colGap = 6;
        const innerPadX = 4;
        const innerPadY = 4.5;
        const colW = (boxW - innerPadX * 2 - colGap * (columns - 1)) / columns;
  
        const rows = [];
        for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
  
        const rowHeights = rows.map((row) => {
          let maxH = 0;
          row.forEach(([_, value]) => {
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(8.2);
            const valueLines = pdf.splitTextToSize(safeText(value), colW);
            const h = innerPadY + 2 + (valueLines.length * 4.0) + 3.5;
            if (h > maxH) maxH = h;
          });
          return maxH;
        });
  
        const totalHeight = rowHeights.reduce((a, b) => a + b, 0) + 3;
        await ensureSpace(totalHeight + 2);
  
        pdf.setFillColor(...COLORS.softGray);
        pdf.setDrawColor(...COLORS.lineGray);
        pdf.rect(boxX, y, boxW, totalHeight);
  
        let currentY = y + 0.8;
  
        rows.forEach((row, rowIndex) => {
          const rowHeight = rowHeights[rowIndex];
  
          row.forEach(([label, value], colIndex) => {
            const x = boxX + innerPadX + colIndex * (colW + colGap);
  
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(6.1);
            pdf.setTextColor(...COLORS.labelGray);
            pdf.text(String(label).toUpperCase(), x, currentY + innerPadY);
  
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(8.2);
            pdf.setTextColor(...COLORS.black);
  
            const valueLines = pdf.splitTextToSize(safeText(value), colW);
            pdf.text(valueLines, x, currentY + innerPadY + 4.8);
          });
  
          currentY += rowHeight;
        });
  
        y += totalHeight + 4;
        pdf.setTextColor(...COLORS.black);
      };
  
      const writeSignature = async (name, matricula, roleLabel) => {
        await ensureSpace(24);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10);
        pdf.text('____________________________________________', 105, y, { align: 'center' });
        y += 7;
  
        if (safeText(name) !== '-') {
          pdf.setFontSize(10);
          pdf.text(safeText(name).toUpperCase(), 105, y, { align: 'center' });
          y += 5;
        }
  
        if (safeText(matricula) !== '-') {
          pdf.setFontSize(9);
          pdf.text(`MAT: ${safeText(matricula)}`, 105, y, { align: 'center' });
          y += 5;
        }
  
        pdf.setFontSize(8);
        pdf.setTextColor(...COLORS.labelGray);
        pdf.text(safeText(roleLabel).toUpperCase(), 105, y, { align: 'center' });
        pdf.setTextColor(...COLORS.black);
      };
  
      const writeFooter = () => {
        const pageHeightFinal = pdf.internal.pageSize.getHeight();
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(7.4);
        pdf.setTextColor(...COLORS.labelGray);
        pdf.text(
          'Documento gerado digitalmente pelo Sistema Oficial do - 3º BPM / PMCE',
          105,
          pageHeightFinal - 6,
          { align: 'center' }
        );
        pdf.setTextColor(...COLORS.black);
      };
  
      return { ensureSpace, blank, setY, getY, writeLine, writeInfoGrid, writeSignature, writeFooter };
    };
  
    const getChecklistGroups = (servico = {}) => {
      const itens = servico?.itens || {};
      return Object.entries(categoriasPrint || {})
        .map(([catName, catItems]) => {
          const rows = catItems
            .filter(itemName => itens[itemName])
            .map(itemName => {
              const info = itens[itemName] || {};
              const isAlterado = info?.status === 'Alterado';
              return {
                label: itemName.toUpperCase(),
                value: isAlterado ? safeText(info?.obs || 'ALTERAÇÃO') : 'OK',
                isAlterado,
              };
            });
          return { title: catName.toUpperCase(), rows };
        })
        .filter(group => group.rows.length > 0);
    };
  
    const estimateChecklistGroupHeight = (pdf, group, width) => {
      const usableWidth = width - 10;
      let height = 12;
  
      group.rows.forEach((row) => {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.0);
        const labelText = `${row.label}:`;
        const labelWidth = Math.min(pdf.getTextWidth(labelText), usableWidth * 0.64);
        const available = Math.max(16, usableWidth - labelWidth - 2);
        const valueLines = pdf.splitTextToSize(row.value, available);
        height += Math.max(4.0, valueLines.length * 3.8 + 0.2);
      });
  
      return Math.max(34, height + 3);
    };
  
    const drawChecklistGroupBox = (pdf, group, x, yTop, width, height) => {
      pdf.setDrawColor(203, 213, 225);
      pdf.rect(x, yTop, width, height);
  
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.4);
      pdf.setTextColor(...COLORS.navyText);
      pdf.text(group.title, x + 2.8, yTop + 5.0);
  
      pdf.setDrawColor(226, 232, 240);
      pdf.line(x + 2.5, yTop + 6.4, x + width - 2.5, yTop + 6.4);
  
      let lineY = yTop + 10.8;
      const bulletX = x + 3.2;
      const labelX = x + 5.6;
      const maxWidth = x + width - 3.2;
  
      group.rows.forEach((row) => {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(6.9);
        pdf.setTextColor(...COLORS.navyText);
        pdf.text('•', bulletX, lineY);
  
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(6.9);
        const labelText = `${row.label}:`;
        pdf.text(labelText, labelX, lineY);
  
        const labelWidth = Math.min(pdf.getTextWidth(labelText), width * 0.62);
        const valueX = labelX + labelWidth + 1.2;
        const available = Math.max(14, maxWidth - valueX);
        const valueLines = pdf.splitTextToSize(row.value, available);
  
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(...(row.isAlterado ? COLORS.change : COLORS.ok));
        pdf.text(valueLines[0] || '-', valueX, lineY);
  
        for (let i = 1; i < valueLines.length; i += 1) {
          lineY += 3.6;
          pdf.text(valueLines[i], valueX, lineY);
        }
  
        lineY += 3.8;
      });
  
      pdf.setTextColor(...COLORS.black);
    };
  
    const addChecklistImagesPages = async (pdf) => {
      if (!checklistImages.length) return;
  
      for (const image of checklistImages) {
        const dataUrl = await toDataUrl(image.src);
        if (!dataUrl) continue;
  
        pdf.addPage();
        await addHeader(pdf);
  
        pdf.setFillColor(...COLORS.redBar);
        pdf.roundedRect(12, 53, 186, 7, 1.2, 1.2, 'F');
        pdf.setTextColor(...COLORS.white);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.7);
        pdf.text('REGISTRO FOTOGRÁFICO DE ALTERAÇÕES', 14, 57.7);
  
        pdf.setTextColor(...COLORS.black);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.7);
        pdf.text(`Imagem: ${safeText(image.label)}`, 12, 66);
  
        try {
          const pageWidth = pdf.internal.pageSize.getWidth();
          const pageHeight = pdf.internal.pageSize.getHeight();
          const imgProps = pdf.getImageProperties(dataUrl);
          const maxW = 138;
          const maxH = 168;
  
          let imgW = maxW;
          let imgH = (imgProps.height * imgW) / imgProps.width;
  
          if (imgH > maxH) {
            imgH = maxH;
            imgW = (imgProps.width * imgH) / imgProps.height;
          }
  
          const x = (pageWidth - imgW) / 2;
          const y = 74;
  
          pdf.setDrawColor(180, 180, 180);
          pdf.rect(x - 1.5, y - 1.5, imgW + 3, imgH + 3);
          pdf.addImage(dataUrl, 'JPEG', x, y, imgW, imgH);
  
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(8.3);
          pdf.setTextColor(...COLORS.black);
          pdf.text(safeText(image.label), pageWidth / 2, y + imgH + 8, { align: 'center' });
  
          pdf.setFont('helvetica', 'italic');
          pdf.setFontSize(7.4);
          pdf.setTextColor(...COLORS.labelGray);
          pdf.text(
            'Documento gerado digitalmente pelo Sistema Oficial do - 3º BPM / PMCE',
            105,
            pageHeight - 6,
            { align: 'center' }
          );
        } catch (error) {
          console.error('Erro ao inserir imagem no PDF:', error);
        }
  
        pdf.setTextColor(...COLORS.black);
      }
    };
  
    const writeChecklistPdf = async (pdf, servico) => {
      await addHeader(pdf);
      const w = makeWriter(pdf);
  
      await w.writeInfoGrid([
        ['DATA', servico?.date ? new Date(servico.date).toLocaleDateString('pt-BR') : '--'],
        ['HORÁRIO', `${safeText(servico?.horaInicial)} às ${safeText(servico?.horaFinal)}`],
        ['TURNO / TIPO', `${safeText(servico?.turno)} - ${safeText(servico?.tipoServico || servico?.tipo || '-')}`],
        ['MODALIDADE', safeText(servico?.modalidade)],
        ['OPM', safeText(servico?.opm || servico?.opmOutra)],
        ['ÁREA DE ATUAÇÃO', safeText(servico?.areaAtuacao)],
        ['HT(S)', safeText(servico?.ht)],
        ['PREFIXO PRINCIPAL', safeText(getServicePrefixo(servico))],
        ['KM ATUAL', safeText(servico?.kmAtual)],
        ['SALDO DO CARTÃO', safeText(servico?.saldoCartao)],
        ['TROCA DE ÓLEO', `${safeText(servico?.trocaOleo)} (Próx: ${safeText(servico?.kmProxima)})`],
      ], 4);
  
      await w.writeLine('COMPOSIÇÃO DA EQUIPE', {
        bold: true,
        size: 6.4,
        color: COLORS.labelGray,
        x: 10,
      });
  
      const equipe = Array.isArray(servico?.equipe) ? servico.equipe.filter(eq => eq?.matricula || eq?.nome) : [];
      const teamBoxHeight = Math.max(10, equipe.length * 4.6 + 4);
      await w.ensureSpace(teamBoxHeight + 4);
      pdf.setDrawColor(...COLORS.lineGray);
      pdf.rect(10, w.getY() + 1, 190, teamBoxHeight);
      w.blank(6);
  
      if (equipe.length === 0) {
        await w.writeLine('Sem equipe registrada.', { size: 8.2, x: 14 });
      } else {
        for (const eq of equipe) {
          await w.writeLine(
            `${safeText(eq?.funcao)}: ${safeText(eq?.posto)} ${safeText(eq?.nomeCompleto || eq?.nome)} (Mat: ${safeText(eq?.matricula)})`,
            { size: 8.2, x: 14 }
          );
        }
      }
  
      w.blank(4);
  
      if (servico?.modalidade !== 'POSTO FIXO' && servico?.modalidade !== 'A PÉ') {
        await w.writeLine('INSPEÇÃO VEICULAR (MECÂNICA E VISUAL)', {
          bold: true,
          size: 6.4,
          color: COLORS.labelGray,
          x: 10,
        });
  
        const groups = getChecklistGroups(servico);
        const leftX = 10;
        const rightX = 105;
        const boxW = 85;
        const gapY = 5;
        let currentY = w.getY() + 3;
        const pageBottomLimit = pdf.internal.pageSize.getHeight() - 18;
  
        for (let i = 0; i < groups.length; i += 2) {
          const left = groups[i];
          const right = groups[i + 1];
  
          const leftH = estimateChecklistGroupHeight(pdf, left, boxW);
          const rightH = right ? estimateChecklistGroupHeight(pdf, right, boxW) : 0;
          const rowHeight = Math.max(leftH, rightH || 0);
  
          if (currentY + rowHeight > pageBottomLimit) {
            pdf.addPage();
            await addHeader(pdf);
            currentY = 53;
          }
  
          drawChecklistGroupBox(pdf, left, leftX, currentY, boxW, rowHeight);
          if (right) drawChecklistGroupBox(pdf, right, rightX, currentY, boxW, rowHeight);
  
          currentY += rowHeight + gapY;
        }
  
        w.setY(currentY);
  
        if (servico?.outrasAlteracoes) {
          await w.ensureSpace(18);
          await w.writeLine('OUTRAS ALTERAÇÕES REGISTRADAS', {
            bold: true,
            size: 6.8,
            color: COLORS.labelGray,
            x: 10,
          });
          pdf.setDrawColor(...COLORS.lineGray);
          pdf.rect(10, w.getY() + 1, 190, 14);
          w.blank(6);
          await w.writeLine(servico.outrasAlteracoes, { size: 8.1, x: 14, maxWidth: 182 });
        }
      }
  
      if (qtdAvarias === 0) {
        w.blank(6);
        await w.writeLine(DECLARACAO_SEM_ALTERACAO, {
          size: 7.5,
          color: COLORS.labelGray,
          x: 10,
          maxWidth: 190,
        });
      }
  
      const minSignatureSpace = 30;
      if (w.getY() + minSignatureSpace > pdf.internal.pageSize.getHeight() - 14) {
        pdf.addPage();
        await addHeader(pdf);
        w.setY(53);
      }
  
      w.blank(10);
      const comandante = servico?.equipe?.[0];
      await w.writeSignature(
        `${safeText(comandante?.posto)} ${safeText(comandante?.nomeCompleto || comandante?.nome || servico?.userName)}`,
        safeText(comandante?.matricula || servico?.matricula),
        'POLICIAL RELATOR / COMANDANTE DA EQUIPE'
      );
  
      w.writeFooter();
      await addChecklistImagesPages(pdf);
    };
  
    const writeOcorrenciaPdf = async (pdf, oc) => {
      await addHeader(pdf);
      const w = makeWriter(pdf);
  
      await w.writeInfoGrid([
        ['DATA', safeText(oc?.dataOcorrencia ? oc.dataOcorrencia.split('-').reverse().join('/') : '-')],
        ['HORA INICIAL', safeText(oc?.horaInicial)],
        ['HORA FINAL', safeText(oc?.horaFinal)],
        ['TURNO', safeText(oc?.turno)],
        ['SUPERVISOR', safeText(oc?.supervisor)],
        ['MIKE DA OCORRÊNCIA', safeText(oc?.mikeOcorrencia)],
        ['LOCAL', safeText(oc?.local)],
        ['COORDENADAS', safeText(oc?.coordenadas)],
        ['MUNICÍPIO', safeText(oc?.municipio)],
        ['OPM', safeText(oc?.opm)],
        ['ÁREA DE ATUAÇÃO', safeText(oc?.areaAtuacao)],
        ['POLICIAMENTO', safeText(oc?.tipoPoliciamento)],
        ['VTR', safeText(oc?.prefixo)],
        ['HT(S)', safeText(oc?.ht)],
        ['APOIO', safeText(oc?.apoio)],
      ], 4);
  
      w.blank(4);
      await w.writeLine('COMPOSIÇÃO DA EQUIPE', { bold: true, size: 6.4, color: COLORS.labelGray, x: 10 });
  
      const equipe = Array.isArray(oc?.equipe) ? oc.equipe.filter(eq => eq?.matricula || eq?.nome) : [];
      if (equipe.length === 0) {
        await w.writeLine('Sem equipe registrada.', { size: 8.1, x: 14 });
      } else {
        for (const eq of equipe) {
          await w.writeLine(
            `${safeText(eq?.funcao)}: ${safeText(eq?.posto)} ${safeText(eq?.nomeCompleto || eq?.nome)} (Mat: ${safeText(eq?.matricula)})`,
            { size: 8.1, x: 14 }
          );
        }
      }
  
      w.blank(4);
      await w.writeLine('NATUREZA DA OCORRÊNCIA', { bold: true, size: 6.4, color: COLORS.labelGray, x: 10 });
      pdf.setFillColor(...COLORS.softGray);
      pdf.setDrawColor(...COLORS.lineGray);
      pdf.rect(10, w.getY() + 1, 190, 10);
      w.blank(6.5);
      await w.writeLine(safeText(oc?.natureza), { bold: true, size: 9.1, x: 14 });
  
      w.blank(5);
      await w.writeLine('NARRATIVA DA OCORRÊNCIA', { bold: true, size: 6.4, color: COLORS.labelGray, x: 10 });
      pdf.setDrawColor(...COLORS.lineGray);
      pdf.rect(10, w.getY() + 1, 190, 34);
      w.blank(6);
      await w.writeLine(safeText(oc?.narrativa), { size: 8.1, x: 14, maxWidth: 182 });
  
      w.blank(6);
      await w.writeInfoGrid([
        ['MATERIAL', safeText(oc?.materialApresentado)],
        ['VEÍCULOS', safeText(oc?.veiculos)],
        ['ARMAS', safeText(oc?.armas)],
        ['DROGAS', safeText(oc?.entorpecentes)],
        ['VALORES', safeText(oc?.valores)],
        ['ENVOLVIDOS / VÍTIMAS', safeText(oc?.envolvidos)],
        ['SUSPEITOS / CONDUZIDOS', safeText(oc?.suspeitos)],
        ['PROCEDIMENTO', safeText(oc?.procedimento)],
        ['CAPITULAÇÃO LEGAL', safeText(oc?.capitulacao)],
        ['SIT. DO CONDUZIDO', safeText(oc?.situacaoConduzido)],
        ['DELEGADO(A)', safeText(oc?.delegado)],
        ['ESCRIVÃO(Ã)', safeText(oc?.escrivao)],
        ['COMENTÁRIOS ADICIONAIS', safeText(oc?.comentarios)],
      ], 3);
  
      w.blank(10);
      const comandante = oc?.equipe?.[0];
      await w.writeSignature(
        `${safeText(comandante?.posto)} ${safeText(comandante?.nomeCompleto || comandante?.nome || oc?.userName)}`,
        safeText(comandante?.matricula || oc?.matricula),
        'POLICIAL RELATOR / COMANDANTE DA EQUIPE'
      );
  
      w.writeFooter();
    };
  
    const writeResumoPdf = async (pdf, lista) => {
      await addHeader(pdf);
      const w = makeWriter(pdf);
      const items = Array.isArray(lista) ? lista : [];
  
      await w.writeInfoGrid([
        ['FILTRO PERÍODO', `${filters?.dataIni ? filters.dataIni.split('-').reverse().join('/') : 'Início'} a ${filters?.dataFim ? filters.dataFim.split('-').reverse().join('/') : 'Hoje'}`],
        ['TOTAL REGISTROS', items.length],
      ], 2);
  
      w.blank(5);
      await w.writeLine('LISTAGEM DE OCORRÊNCIAS', { bold: true, size: 8.8, color: COLORS.indigo, x: 10 });
  
      if (items.length === 0) {
        await w.writeLine('Nenhum registro para exibir.', { size: 8.1, x: 12 });
      } else {
        for (const c of items) {
          await w.writeLine(
            `${safeText(c?.dataOcorrencia ? c.dataOcorrencia.split('-').reverse().join('/') : '-')} ${safeText(c?.horaInicial)} | ${safeText(c?.natureza)}`,
            { bold: true, size: 8.2, x: 12, maxWidth: 186 }
          );
          await w.writeLine(
            `${safeText(c?.equipe?.[0]?.posto)} ${safeText(c?.equipe?.[0]?.nome)} | ${safeText(c?.prefixo || c?.tipoPoliciamento)} | ${safeText(c?.municipio)}`,
            { size: 8.0, x: 14, maxWidth: 184 }
          );
          w.blank(1.5);
        }
      }
  
      w.blank(10);
      await w.writeSignature('', '', 'OFICIAL / SUPERVISOR DO DIA');
      w.writeFooter();
    };
  
    const writePanoramaPdf = async (pdf, servicosTabela, frotaTabela) => {
      await addHeader(pdf);
      const w = makeWriter(pdf);
      const servicosLista = Array.isArray(servicosTabela) ? servicosTabela : [];
      const frotaLista = Array.isArray(frotaTabela) ? frotaTabela : [];
  
      await w.writeInfoGrid([
        ['DATA DE REFERÊNCIA', safeText(filters?.date)],
        ['TOTAL DA FROTA ANALISADA', frotaLista.length],
        ['TOTAL DE SERVIÇOS NA TABELA', servicosLista.length],
      ], 3);
  
      w.blank(5);
      await w.writeLine('SERVIÇOS DO DIA', { bold: true, size: 8.8, color: COLORS.indigo, x: 10 });
      if (servicosLista.length === 0) {
        await w.writeLine('Nenhum serviço encontrado.', { size: 8.1, x: 12 });
      } else {
        for (let i = 0; i < servicosLista.length; i += 1) {
          const serv = servicosLista[i];
          const prefixo = serv?.prefixo || serv?.modalidade || '-';
          await w.writeLine(
            `${i + 1}. ${safeText(prefixo)} | ${safeText(serv?.modalidade)} | ${safeText(serv?.turno)} | ${safeText(serv?.areaAtuacao)}`,
            { size: 8.0, x: 12 }
          );
        }
      }
  
      if (frotaLista.length > 0) {
        w.blank(5);
        await w.writeLine('FROTA', { bold: true, size: 8.8, color: COLORS.blue, x: 10 });
        for (let i = 0; i < frotaLista.length; i += 1) {
          const item = frotaLista[i];
          await w.writeLine(
            `${i + 1}. ${safeText(item?.prefixo || item?.placa)} | ${safeText(item?.status || item?.condicao)} | ${safeText(item?.modelo)}`,
            { size: 8.0, x: 12 }
          );
        }
      }
  
      w.writeFooter();
    };
  
    const writeOficinaPdf = async (pdf, item) => {
      await addHeader(pdf);
      const w = makeWriter(pdf);
  
      await w.writeInfoGrid([
        ['PREFIXO', safeText(item?.prefixo)],
        ['PLACA', safeText(item?.placa)],
        ['MODELO', safeText(item?.modelo)],
        ['CONDIÇÃO', safeText(item?.condicao)],
        ['LOCAL INOPERANTE', safeText(item?.localInoperante)],
      ], 3);
  
      w.writeFooter();
    };
  
    const generatePdf = async () => {
      if (generatingPdf) return;
  
      setGeneratingPdf(true);
      setErrorMsg('');
      setPdfReady(false);
  
      try {
        const pdf = new jsPDF('p', 'mm', 'a4');
  
        if (isOcorrencia) await writeOcorrenciaPdf(pdf, docData || {});
        else if (isResumoOcorrencias) await writeResumoPdf(pdf, docData || []);
        else if (isPanorama) await writePanoramaPdf(pdf, docData || [], frotaData || []);
        else if (isOficina) await writeOficinaPdf(pdf, docData || {});
        else await writeChecklistPdf(pdf, docData || {});
  
        pdf.save(getPdfFileName());
        setPdfReady(true);
      } catch (error) {
        console.error('Erro ao gerar PDF:', error);
        setErrorMsg(error?.message || 'Falha ao gerar PDF.');
      } finally {
        setGeneratingPdf(false);
      }
    };
  
    return (
      <div className="fixed inset-0 z-[120] bg-gray-500/80 overflow-auto flex flex-col text-sm">
        <div className="bg-gray-900 text-white p-4 flex justify-between items-center shadow-lg sticky top-0">
          <div className="flex items-center">
            <Info className="text-yellow-400 mr-2" />
            <span>Salvar como PDF no padrão visual oficial.</span>
          </div>
  
          <div className="space-x-3">
            <button
              type="button"
              onClick={generatePdf}
              disabled={generatingPdf}
              className={`px-4 py-2 rounded font-bold ${
                generatingPdf ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500'
              }`}
            >
              {generatingPdf ? 'Gerando...' : 'Gerar PDF'}
            </button>
  
            <button
              type="button"
              onClick={onClose}
              className="bg-red-600 px-4 py-2 rounded font-bold hover:bg-red-500"
            >
              Fechar
            </button>
          </div>
        </div>
  
        <div className="bg-white w-full max-w-[21cm] min-h-[29.7cm] mx-auto my-8 shadow-2xl p-10 font-sans text-gray-900 leading-tight">
          <div className="border-b-2 border-gray-400 pb-4 mb-6 flex flex-col items-center">
            <div className="flex items-center justify-center space-x-12 mb-4 w-full">
              <div className="flex items-center space-x-3">
                <img src={PM_LOGO_URL} alt="Polícia" className="w-12 h-14 object-contain" />
                <div className="text-left flex flex-col justify-center text-black">
                  <h1 className="font-black text-lg leading-tight uppercase tracking-wide">
                    Polícia
                    <br />
                    Militar
                    <br />
                    do Ceará
                  </h1>
                  <p className="text-[8px] font-bold mt-1 uppercase tracking-wide">
                    "Raça de Fortes, Povo de Bravos"
                  </p>
                </div>
              </div>
  
              <div className="flex items-center space-x-3">
                <img src={ESTADO_LOGO_URL} alt="Governo do Ceará" className="w-12 h-14 object-contain" />
                <div className="text-left flex flex-col justify-center text-[#1e4650]">
                  <h1 className="font-black text-2xl leading-none tracking-widest">CEARÁ</h1>
                  <h2 className="font-bold text-[10px] tracking-widest uppercase mt-0.5">Governo do Estado</h2>
                  <p className="text-[7px] mt-1 font-semibold uppercase leading-tight">
                    Secretaria da Segurança
                    <br />
                    Pública e Defesa Social
                  </p>
                </div>
              </div>
            </div>
  
            <div className="text-center mt-2">
              <h4 className="text-white font-bold bg-gray-800 inline-block px-8 py-1.5 rounded uppercase tracking-widest text-sm">
                {getTitle()}
              </h4>
            </div>
          </div>
  
          <div className="bg-gray-100 p-4 mb-6 rounded text-sm border border-gray-300">
            <p><b>Tipo:</b> {type}</p>
            <p><b>Status:</b> {generatingPdf ? 'Gerando...' : pdfReady ? 'PDF gerado com sucesso.' : 'Pronto para exportação.'}</p>
            {isChecklist && <p><b>Qtd. de avarias:</b> {qtdAvarias}</p>}
            {isChecklist && checklistImages.length > 0 && <p><b>Imagens anexadas:</b> {checklistImages.length}</p>}
            {errorMsg && <p className="text-red-600 mt-2"><b>Erro:</b> {errorMsg}</p>}
          </div>
  
          {isChecklist && docData && (
            <div className="text-xs text-gray-700">
              <p>Clique em GERAR PDF para ver os dados completos da ENTRADA DE SERVIÇO.</p>
            </div>
          )}
  
          <div className="mt-10 pt-4 border-t text-center text-[10px] text-gray-400">
            Documento gerado digitalmente pelo Sistema Oficial do - 3º BPM / PMCE
          </div>
        </div>
      </div>
    );
  }
  