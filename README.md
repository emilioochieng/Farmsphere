# FarmSphere 🌱

### Growing Agriculture. Connecting Opportunities.

FarmSphere is an agricultural consultancy and technology initiative focused on connecting farmers with agricultural expertise, technology, investment opportunities and markets.

Starting in Nyanza, Kenya, FarmSphere has a long-term vision of expanding its services across all 47 counties and eventually beyond Kenya.

## 1. Project Overview

FarmSphere aims to strengthen agricultural productivity and agribusiness development through:

- Agricultural consultancy.
- Farmer training and extension services.
- Agribusiness development.
- Soil and crop management advice.
- Agricultural technology.
- Market access and linkages.
- Investment and partnership opportunities.

The platform is designed to serve farmers, investors, agricultural professionals and strategic partners.

## 2. TerraPulse AI

### Smarter Soil. Better Farming. Higher Yields.

TerraPulse AI is the farmer-focused technology platform integrated into the FarmSphere ecosystem.

It is being developed to support farmers through digital farm management, soil assessments, crop guidance and access to agricultural expertise.

### Planned and implemented capabilities

- Dedicated farmer registration and login.
- Farmer dashboard.
- Farmer profile management.
- Farm information management.
- Soil analysis records.
- Crop recommendations.
- Farm image storage.
- Agronomist review support.

Some advanced agricultural intelligence features remain under development.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Responsive styling |
| JavaScript | Frontend functionality |
| Supabase | Backend infrastructure |
| Supabase Auth | Farmer and administrator authentication |
| PostgreSQL | Application database |
| Supabase Storage | Farm image storage |
| Resend | Email delivery integration and testing |
| GitHub | Version control and collaboration |
| GitHub Pages | Public website hosting |

## 4. System Architecture

FarmSphere and TerraPulse AI share one Supabase project while maintaining separate user experiences.

### FarmSphere
- Public website.
- Investor and partnership engagement.
- Application management.
- Administrator dashboard.
- Role-based administrator access.

### TerraPulse AI
- Farmer registration and login.
- Farmer dashboard.
- Farmer profiles.
- Farm records.
- Soil analysis and crop recommendation data.

Both platforms use the same Supabase Auth infrastructure, with farmer and administrator access separated through application-level roles and permissions.

## 5. Database Structure

The Supabase project includes the following tables:

### FarmSphere administration
- `admin_users`
- `applications`
- `audit_logs`

### TerraPulse AI
- `farmer_profiles`
- `farms`
- `soil_analyses`
- `crop_recommendations`
- `farm_images`
- `agronomist_reviews`

Row Level Security (RLS) is enabled on the relevant tables to support controlled access to application and farmer information.

## 6. Administrator Management

The FarmSphere administration system supports role-based access for:

- Super Administrator
- Application Manager
- Farmer Relations Officer
- Investor Relations Officer
- Partnership Manager

Administrative functionality includes application management, status updates, dashboard reporting, data exports and controlled administrator management.

## 7. Email Integration

Resend has been introduced as the intended transactional email provider for Supabase authentication.

### Current progress
- Resend account created.
- API key generated and stored privately.
- Resend API test email successfully delivered.
- Supabase Custom SMTP enabled.
- Production SMTP configuration and farmer verification delivery still require completion and testing.

### Pending
- Verify a FarmSphere sending domain.
- Complete production SMTP configuration.
- Test farmer email verification.
- Confirm authentication redirect and login workflows.

The Resend test sender is not intended for unrestricted production farmer emails.

## 8. Deployment and Development

Public website:

https://emilioochieng.github.io/Farmsphere/

GitHub repository:

https://github.com/emilioochieng/Farmsphere

The TerraPulse integration is being developed on:

`feature/terrapulse-integration`

The integration should be validated before merging into the main branch.

## 9. Current Development Status

### Implemented
- FarmSphere public website.
- FarmSphere administrator dashboard.
- Administrator roles and access controls.
- Application management infrastructure.
- TerraPulse AI landing page.
- Farmer registration and login interfaces.
- Farmer dashboard interface.
- Shared Supabase project integration.
- Farmer database schema and RLS infrastructure.
- Resend API test email.

### In progress
- Production farmer email verification.
- SMTP configuration and testing.
- End-to-end farmer authentication validation.
- Further TerraPulse AI functionality.
- Domain acquisition and production email setup.

## 10. Future Development

The next development priorities include:

1. Complete farmer authentication and email verification.
2. Validate farmer dashboard access and profile creation.
3. Develop practical soil assessment functionality.
4. Implement crop recommendation workflows.
5. Expand agronomist review functionality.
6. Improve farm management and reporting.
7. Complete production deployment preparations.
8. Expand FarmSphere's agricultural network across Kenya.

## 11. Project Vision

FarmSphere seeks to bridge the gap between agricultural knowledge, technology, investment and market opportunities.

Through TerraPulse AI, the initiative aims to make practical agricultural technology more accessible to farmers and agricultural stakeholders.

**Growing Agriculture. Connecting Opportunities.**

---

Developed as part of the FarmSphere initiative.

**Founder:** Emilio Ochieng  
**GitHub:** https://github.com/emilioochieng
