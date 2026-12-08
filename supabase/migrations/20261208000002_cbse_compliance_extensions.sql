-- Strictly additive migration for CBSE Circular 01/2026 & Clause 14.5 compliance
alter table public.disclosure_info
  add column if not exists annual_report_pdf_url text not null default '',
  add column if not exists vice_principal text not null default 'To be updated by School Office';
