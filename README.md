# HealthChain Frontend

A modern, TypeScript-based healthcare management dashboard built with React and Vite.

## Tech Stack

- React 
- TypeScript
- Vite
- Socket.IO (for real-time updates)

## Features

- Patient Dashboard with real-time stats
- Doctor Search and Appointment Booking
- Medical Records Management
- Real-time Notifications
- Wallet Integration for Web3 Features
- Activity Logs
- Doctor Dashboard with Patient Management

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Project Structure

```
src/
  components/
    common/       # Shared components
    doctor/       # Doctor-specific components
    patient/      # Patient-specific components
  pages/          # Main route pages
  services/       # API and Web3 services
  types/          # TypeScript type definitions
  utils/         # Helper functions and utilities
  theme/         # Theme configurations
```

## Development

- Run type checks: `npx tsc --noEmit`
- Run dev server: `npm run dev`
- Build: `npm run build`
- Preview build: `npm run preview`