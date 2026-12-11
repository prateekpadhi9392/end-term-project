import React, { useEffect, useState } from 'react';
import { Check, Copy, Send, X } from 'lucide-react';
import { SupplierMetric } from '../types/supplyChain';

interface FollowUpModalProps {
  supplier: SupplierMetric | null;
  onClose: () => void;
}

export const FollowUpModal: React.FC<FollowUpModalProps> = ({ supplier, onClose }) => {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supplier) return;
    const targetOtif = Math.min(92, Math.max(82, Math.round(supplier.otifRate + 12)));
    setSubject(
      `Action Required: Delivery & Quality Review for ${supplier.supplier} (${supplier.otifRate.toFixed(1)}% OTIF)`
    );
    setBody(
      `Dear ${supplier.supplier} Account Team,\n\n` +
        `Our ChainPulse review across ${supplier.orders} purchase orders shows composite OTIF at ${supplier.otifRate.toFixed(1)}% ` +
        `(On-Time: ${supplier.onTimeRate.toFixed(1)}%, In-Full: ${supplier.inFullRate.toFixed(1)}%) and a defect rate of ${supplier.defectRate.toFixed(2)}%.\n\n` +
        `Primary disruption driver: ${supplier.topDelayReason} (averaging ${supplier.avgDelayDays.toFixed(1)} days late on delayed orders).\n\n` +
        `Requested Corrective Steps:\n` +
        `1. Share a root-cause corrective plan addressing ${supplier.topDelayReason} within 48 hours.\n` +
        `2. Enforce pre-dispatch quality checks to reduce defects below 1.50%.\n` +
        `3. Restore composite OTIF to >= ${targetOtif}% over the next two dispatch cycles.\n\n` +
        `Regards,\nSupply Chain Operations Desk`
    );
    setStatusMsg(null);
    setCopied(false);
  }, [supplier]);

  if (!supplier) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendWebhook = async () => {
    if (!webhookUrl.trim()) {
      setStatusMsg('Enter a valid Make.com webhook URL or copy the approved message above.');
      return;
    }
    setSending(true);
    setStatusMsg(null);
    try {
      const res = await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approvedByManager: true,
          supplier: supplier.supplier,
          otifRate: Number(supplier.otifRate.toFixed(1)),
          defectRate: Number(supplier.defectRate.toFixed(2)),
          topDelayReason: supplier.topDelayReason,
          subject,
          message: body,
          sentAt: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        throw new Error(`Webhook responded with status ${res.status}`);
      }
      setStatusMsg('Approved supplier follow-up payload sent to Make.com webhook.');
    } catch (err) {
      setStatusMsg(
        err instanceof Error
          ? `Webhook dispatch failed (${err.message}). You can copy the approved message directly.`
          : 'Webhook dispatch failed.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="followup-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-4 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="followup-modal-title" className="text-lg font-semibold text-slate-900">
              Supplier Follow-Up Approval
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review and edit the draft before copying or sending via your Make.com webhook.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close follow-up dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="followup-subject" className="block text-xs font-medium text-slate-700 mb-1">
              Email Subject
            </label>
            <input
              id="followup-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="followup-body" className="block text-xs font-medium text-slate-700 mb-1">
              Message Draft (Human Approval Required)
            </label>
            <textarea
              id="followup-body"
              rows={8}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="make-webhook" className="block text-xs font-medium text-slate-700 mb-1">
              Optional Make.com Webhook URL
            </label>
            <input
              id="make-webhook"
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hook.eu2.make.com/..."
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        {statusMsg && (
          <div className="p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
            {statusMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 min-h-[40px] cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Draft'}</span>
          </button>

          <button
            type="button"
            onClick={handleSendWebhook}
            disabled={sending}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 min-h-[40px] cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'Sending...' : 'Approve & Send to Make.com'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
