# N8N PWA App

A Progressive Web App built with Next.js that integrates with N8N workflows. This app provides a chat interface where users can interact with N8N agents through authenticated sessions.

## Features

- 🔐 **Authentication**: Secret key-based authentication with session management
- 💬 **Chat Interface**: Clean and intuitive chat UI for interacting with N8N agents
- 📱 **PWA Support**: Installable Progressive Web App with offline capabilities
- 🎨 **Modern UI**: Built with Tailwind CSS for a beautiful, responsive design
- 🏪 **State Management**: Zustand for efficient state management
- 📝 **TypeScript**: Full type safety throughout the application

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **PWA**: next-pwa

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables:
   Create a `.env.local` file in the root directory (or copy from `.env.example`):

```env
# Secret key for authentication
SECRET_KEY=your-secret-key-here

# N8N Webhook URL
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/path
```

**Note**: The `.env.local` file is gitignored and should not be committed to version control. Use `.env.example` as a template.

3. Run the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   │   ├── auth/         # Authentication endpoints
│   │   └── chat/         # Chat endpoints
│   ├── layout.tsx        # Root layout
│   ├── page.tsx          # Home page
│   └── globals.css       # Global styles
├── components/           # React components
│   ├── auth/            # Authentication components
│   └── chat/            # Chat components
├── lib/                 # Utility functions
│   ├── api.ts          # API client
│   └── storage.ts      # LocalStorage utilities
├── store/              # Zustand stores
│   ├── authStore.ts   # Authentication state
│   └── chatStore.ts   # Chat state
└── types/              # TypeScript types
    └── index.ts       # Type definitions
```

## Authentication Flow

1. User enters secret key on login page
2. Backend validates the secret key
3. If valid, session is created and key is stored in localStorage
4. On subsequent visits, the app checks localStorage and validates the key
5. User is automatically logged in if the key is still valid

## Chat Flow

1. After authentication, user sees the chat interface
2. User types a message and sends it
3. Frontend calls the backend API with the message and secret key
4. Backend calls N8N workflow and streams the response
5. Response is displayed in the chat interface

## Next Steps

- Implement N8N workflow integration in `/src/app/api/chat/route.ts`
- Add streaming support for real-time responses
- Enhance error handling and retry logic
- Add message history persistence
- Implement logout functionality

## Building for Production

```bash
npm run build
npm start
```

## License

MIT
