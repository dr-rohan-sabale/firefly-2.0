# Overview

This is a personal finance management application called "Firefly III" - a full-stack web application for tracking income, expenses, budgets, and financial accounts. The application provides a comprehensive dashboard for users to manage their personal finances with features including transaction tracking, budget management, account oversight, and financial reporting with charts and analytics.

The application now includes a **pinnable widget system** that allows users to pin their most-used dashboard widgets to the top for immediate access after login. Users can hover over any widget to see pin/unpin options, and pinned widgets are displayed in a dedicated section at the top of the dashboard.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/ui components built on top of Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts for data visualization

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API endpoints with structured route handlers
- **Middleware**: Custom logging, JSON parsing, and error handling middleware
- **Development**: Hot reload with Vite integration for seamless development experience

## Authentication & Authorization
- **Provider**: Replit Auth using OpenID Connect (OIDC)
- **Session Management**: Express sessions with PostgreSQL session store using connect-pg-simple
- **Strategy**: Passport.js with OpenID Connect strategy
- **Security**: HTTP-only cookies, CSRF protection, and secure session configuration

## Data Storage
- **Database**: PostgreSQL with connection pooling via Neon serverless
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Connection**: @neondatabase/serverless with WebSocket support for serverless environments

## Database Schema Design
- **Users**: Core user information with Replit Auth integration
- **Accounts**: Financial accounts (checking, savings, credit cards) with type classification
- **Categories**: Expense/income categorization system
- **Transactions**: Financial transactions with source/destination account tracking
- **Budgets**: Budget planning with category associations and period management
- **Sessions**: Session storage table for authentication persistence

## Key Architectural Patterns
- **Monorepo Structure**: Shared schema and types between client and server
- **Type Safety**: End-to-end TypeScript with Zod validation schemas
- **Component Architecture**: Reusable UI components with consistent design system
- **Error Handling**: Centralized error handling with user-friendly error messages
- **Data Validation**: Schema validation on both client and server sides
- **Responsive Design**: Mobile-first approach with adaptive layouts

# External Dependencies

## Database & Infrastructure
- **Neon Database**: Serverless PostgreSQL database hosting
- **Replit**: Hosting platform with integrated authentication and development environment

## Authentication Services
- **Replit Auth**: OAuth/OIDC authentication provider integrated with Replit platform

## Frontend Libraries
- **Radix UI**: Headless UI component primitives for accessibility
- **Tailwind CSS**: Utility-first CSS framework for styling
- **TanStack Query**: Data fetching and caching library
- **React Hook Form**: Form state management and validation
- **Zod**: Runtime type validation and schema definition
- **Recharts**: Chart and data visualization library
- **Wouter**: Lightweight client-side routing
- **date-fns**: Date manipulation and formatting utilities

## Backend Libraries
- **Express.js**: Web application framework for Node.js
- **Drizzle ORM**: Type-safe SQL query builder and ORM
- **Passport.js**: Authentication middleware
- **connect-pg-simple**: PostgreSQL session store for Express
- **ws**: WebSocket library for Neon database connections

## Development Tools
- **Vite**: Build tool and development server with hot reload
- **TypeScript**: Static type checking and compilation
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration