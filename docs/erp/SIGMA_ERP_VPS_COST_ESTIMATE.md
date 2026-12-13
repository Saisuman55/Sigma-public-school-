# SIGMA_ERP_VPS_COST_ESTIMATE.md — VPS Sizing & INR Operating Budget

**Currency:** Indian Rupees (INR, ₹) • **Reference Rate:** ~₹85/USD, ~₹91/EUR (excluding 18% GST unless noted)  
**Software Licensing Cost (Frappe Framework, ERPNext, Frappe Education, `sigma_school`):** **₹0** (GNU GPLv3 / MIT open-source).  
> **Transparency Note:** Open-source licensing is ₹0, **not** total cost of ownership. Hosting, backups, transactional email, domain/TLS, maintenance, and optional SMS/gateway fees are budgeted separately below.

---

## 1. VPS Sizing Scenarios (India / Mumbai Region)

| Scenario | Target Load | Recommended VPS Spec | Why This Spec |
| :--- | :--- | :--- | :--- |
| **Small (Minimum Viable)** | < 400 students, < 25 concurrent staff/parents | **4 vCPU, 8 GB RAM, 100 GB NVMe/SSD** | Minimum safe floor for MariaDB 11.8 + 2 Redis instances + Gunicorn + 2 RQ workers + Nginx without OOM kills. |
| **Medium (Recommended)** | 400–1,200 students, 30–80 concurrent users (fee & exam peaks) | **4–6 vCPU, 16 GB RAM, 160–200 GB NVMe** | Leaves headroom for MariaDB InnoDB buffer pool (6–8 GB), WeasyPrint/wkhtmltopdf report card bursts, and zero-swap stability. |
| **Larger (High-Capacity)** | 1,200+ students, heavy parent portal & document storage | **8 vCPU, 32 GB RAM, 320+ GB NVMe** | Handles concurrent fee deadlines, bulk report-card PDF generation, and multi-year document archives. |

---

## 2. India-Region VPS Provider Comparison (4 vCPU / 8–16 GB RAM Benchmark)

| Provider | India DC | Plan Reference | Verified Base Price | Est. INR / Month (excl. GST) | Key Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DigitalOcean** | Bangalore / Mumbai route | Basic Droplet (4 vCPU / 8 GB / 160 GB SSD) | $48/mo ([digitalocean.com](https://www.digitalocean.com/pricing/droplets)) | **~₹4,080/mo** | Strong reliability, snapshots (+20%), predictable network; requires intl card or local partner. |
| **DigitalOcean** | Bangalore / Mumbai route | Basic Droplet (8 vCPU / 16 GB / 320 GB SSD) | $96/mo ([digitalocean.com](https://www.digitalocean.com/pricing/droplets)) | **~₹8,160/mo** | Recommended Medium tier if choosing DigitalOcean. |
| **Vultr** | Mumbai / Delhi NCR | Cloud Compute (4 vCPU / 8 GB / 160 GB SSD) | $40/mo ([vultr.com/pricing](https://www.vultr.com/pricing/)) | **~₹3,400/mo** | Direct Mumbai node, hourly billing, $48/mo (~₹4,080) High-Perf NVMe option; 16 GB tier ~$80–$96/mo (~₹6,800–₹8,160). |
| **Hostinger India** | Mumbai / Pune | KVM 4 (4 vCPU / 16 GB RAM / 200 GB NVMe) | ₹1,099/mo (24-mo promo) / ₹2,399/mo renewal ([hostinger.in](https://www.hostinger.in/vps-hosting)) | **₹1,099 – ₹2,399/mo** | Best INR value for 16 GB RAM in India; requires 24-month upfront term for promo rate. |
| **Contabo** | Navi Mumbai | Cloud VPS 4 (4 vCPU / 8 GB RAM / 100 GB SSD) | ~€8.50/mo + India DC fee ([contabo.com](https://contabo.com/en/vps/)) | **~₹850 – ₹1,250/mo** | Lowest raw cost in Navi Mumbai, but shared CPU/disk I/O can bottleneck heavy report-card PDF jobs. |

> **Recommendation:** For **Medium (Recommended)** school operations, choose **Hostinger KVM 4 (16 GB RAM, India DC, ~₹2,399/mo standard)** for budget efficiency or **Vultr Mumbai High-Perf NVMe / DigitalOcean (8–16 GB RAM, ₹4,080–₹8,160/mo)** for maximum I/O & snapshot reliability.

---

## 3. Complete Implementation & Operating Budgets (INR)

| Cost Item | Minimum Viable (Small) | Recommended (Medium) | Higher-Capacity (Large) | Notes / Source |
| :--- | :---: | :---: | :---: | :--- |
| **Frappe + ERPNext + Education + `sigma_school` Licences** | **₹0** | **₹0** | **₹0** | Open-source (GPLv3 / MIT) |
| **VPS Hosting (India / Mumbai)** | ₹1,250/mo *(Contabo 8GB)* | ₹2,399/mo *(Hostinger 16GB renewal)* or ₹4,080 *(Vultr/DO)* | ₹8,160/mo *(DO/Vultr 16–32GB)* | Verified provider rates excl. 18% GST |
| **Encrypted Off-Site Backups (Backblaze B2 / S3, ~100–250 GB)** | ₹150/mo | ₹300/mo | ₹600/mo | Backblaze B2 ~$6/TB/mo (~₹510/TB) |
| **Domain & DNS (`sigmaschoolkhordha.com` subdomain)** | ₹0 *(existing)* | ₹0 *(existing)* | ₹0 *(existing)* | Uses `erp.` subdomain + Let's Encrypt TLS (₹0) |
| **Transactional Email (ERP internal: AWS SES / Resend / SMTP)** | ₹0 – ₹400/mo | ₹400 – ₹900/mo | ₹1,700/mo | Public enquiry email stays on existing Next.js transport |
| **Monitoring & Uptime (UptimeRobot / Netdata / Grafana)** | ₹0 | ₹0 – ₹600/mo | ₹1,500/mo | Free/self-hosted tier available |
| **Optional SMS / WhatsApp Alerts (DLT + Meta/MSG91)** | ₹0 *(disabled)* | ₹800 – ₹1,500/mo *(est.)* | ₹2,500/mo *(est.)* | Optional; billed per message |
| **Payment Gateway (Razorpay / UPI)** | 0%–2% MDR | 0%–2% MDR *(UPI often 0%)* | 0%–2% MDR | Per-transaction; paid by school or convenience fee |
| **Estimated Monthly Operating Cost (excl. GST)** | **~₹1,400 – ₹1,800/mo** | **~₹3,900 – ₹6,500/mo** | **~₹14,460/mo** | |
| **Estimated Annual Operating Cost (12 mo)** | **~₹16,800 – ₹21,600/yr** | **~₹46,800 – ₹78,000/yr** | **~₹1,73,520/yr** | |
| **One-Time Setup, `sigma_school`, Migration & Staff Training (Est.)** | ₹25,000 – ₹40,000 *(est.)* | ₹50,000 – ₹85,000 *(est.)* | ₹90,000 – ₹1,40,000 *(est.)* | Depends on legacy ERP export cleanliness & report-card scope |
| **Estimated 3-Year Total Cost of Ownership (TCO)** | **~₹75,000 – ₹1,05,000** | **~₹1,90,000 – ₹3,19,000** | **~₹6,10,000 – ₹6,60,000** | Excludes 18% GST and optional SMS volume |
