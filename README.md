# Talent Market Scout Agent

An AI-powered recruitment market intelligence application that helps recruiters explore talent availability, hiring trends, salary insights, in-demand skills, and sourcing opportunities for a target role and location.

The application combines a React dashboard with a FastAPI backend and a four-stage LangGraph workflow. The workflow creates a research plan, gathers web results, analyzes the collected evidence, and generates a structured hiring-market report.

## Features

- **AI-assisted research planning:** Gemini generates a focused set of research tasks from the hiring requirements.
- **Web research:** Tavily Search collects relevant web results for the requested role, location, and experience level.
- **Market analysis:** Gemini analyzes the collected research and returns structured insights, source references, and chart data where numerical evidence is available.
- **Research report generation:** Gemini creates a detailed Markdown report with references and research limitations.
- **Market insights dashboard:** Displays an executive summary, hiring trends, salary insights, in-demand skills, talent availability, hiring locations, and related insights.
- **Charts and PDF export:** Visualizes available chart data with Recharts and exports reports as PDF using jsPDF.
- **Research History and Reports:** Keeps completed reports in browser local storage and lets users reopen or download them.
- **Profile and Settings:** Stores the workspace profile, theme, and research preferences in browser local storage.
- **Responsive navigation:** Includes a mobile navigation drawer for smaller screens.

## Technology Stack

### Frontend
- React 19
- Vite 8
- Recharts
- React Markdown
- jsPDF
- JavaScript and CSS

### Backend
- Python
- FastAPI
- Uvicorn
- LangGraph
- LangChain
- Google Gemini through `langchain-google-genai`
- Tavily Search
- Pydantic
- python-dotenv

## Architecture

```mermaid
flowchart TD
    A[React + Vite UI] -->|POST /api/research/run| B[FastAPI]
    B --> C[LangGraph workflow]
    C --> D[Planner agent]
    D --> E[Researcher agent]
    E --> F[Analyst agent]
    F --> G[Reporter agent]
    D -.-> H[Google Gemini]
    E -.-> I[Tavily Search]
    F -.-> H
    G -.-> H
    G --> C
    C --> B
    B --> A
    A --> J[Dashboard, Charts and PDF]
    A --> K[Browser localStorage]
```

### Research workflow

1. **Planner:** Uses Gemini to turn the submitted hiring requirements into five research tasks.
2. **Researcher:** Uses Tavily to search the web for each task and collects result titles, URLs, content, and relevance scores.
3. **Analyst:** Uses Gemini to identify trends, salary information, skills, talent availability, sourcing channels, competitor insights, research gaps, and supported chart data.
4. **Reporter:** Uses Gemini to write a structured Markdown hiring-market report with references and limitations.

The backend currently executes these agents sequentially in a LangGraph `StateGraph`.

## Project Structure

```text
talent-market-scout/
├── backend/
│   ├── app/
│   │   ├── agent/
│   │   │   ├── analyst.py
│   │   │   ├── graph.py
│   │   │   ├── planner.py
│   │   │   ├── reporter.py
│   │   │   ├── researcher.py
│   │   │   └── state.py
│   │   ├── main.py
│   │   └── schemas.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the project:

- Python 3.11 or 3.12
- Node.js compatible with Vite 8 (Node.js 20.19+ or 22.12+)
- npm
- Google Gemini API key
- Tavily API key

## Environment Variables

Create a file named `backend/.env`:

```env
GOOGLE_API_KEY=your_google_gemini_api_key
TAVILY_API_KEY=your_tavily_api_key
```

Get API keys from:

- Google AI Studio: https://aistudio.google.com/app/apikey
- Tavily: https://tavily.com/

**Security:** Never commit `backend/.env`, API keys, or other credentials to GitHub. The repository's `.gitignore` is configured to ignore `.env` files. Use `.env.example` as a placeholder template only.

## Installation and Setup

Run the backend and frontend in two separate terminals.

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd talent-market-scout
```

Replace `<YOUR_GITHUB_REPOSITORY_URL>` with the URL of your GitHub repository.

### 2. Configure the backend

Create and activate a virtual environment from the project root.

**Windows PowerShell:**

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks script activation, use Command Prompt activation instead:

```bat
.venv\Scripts\activate.bat
```

Install backend dependencies:

```powershell
cd backend
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Create `backend/.env` and add your Google Gemini and Tavily API keys as shown above.

Start the backend:

```powershell
python -m uvicorn app.main:app --reload
```

The backend runs at:

- API base: http://127.0.0.1:8000
- Health check: http://127.0.0.1:8000/api/health
- Interactive API documentation: http://127.0.0.1:8000/docs

### 3. Configure the frontend

Open a **second terminal** at the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal. With the default Vite configuration, it is:

http://localhost:5173

The current frontend calls the backend at `http://localhost:8000`. The backend CORS configuration currently allows the Vite development origin `http://localhost:5173`.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Backend welcome message |
| `GET` | `/api/health` | Backend health check |
| `POST` | `/api/research/validate` | Validate hiring requirements |
| `POST` | `/api/research/run` | Execute the complete research workflow |

### Research request example

`POST /api/research/run`

```json
{
  "job_title": "Python Developer",
  "location": "Noida, India",
  "experience": "0-2 years",
  "work_mode": "Hybrid",
  "employment_type": "Full-time"
}
```

Allowed values for `experience`:
- `0-2 years`
- `2-4 years`
- `4-7 years`
- `7-10 years`
- `10+ years`

Allowed values for `work_mode`:
- `Remote`
- `Hybrid`
- `On-site`

Allowed values for `employment_type`:
- `Full-time`
- `Part-time`
- `Contract`
- `Internship`

A successful response includes the submitted requirements, research plan, collected market data, structured analysis, and final Markdown report.

## Local Data and Current Limitations

- Research history, profile details, theme, and research preferences are stored in the browser's `localStorage`.
- This data is local to the browser and device. It is not synchronized to a server or shared between users/devices.
- The project currently has no user authentication or server-side database persistence.
- The frontend currently uses the local development API URL `http://localhost:8000`; deployment requires configuring the API URL and CORS origins for the deployed environment.
- Research quality depends on the availability, relevance, and freshness of third-party web sources and the configured API services.
- AI-generated findings should be checked against their cited sources, especially salary ranges and numerical market claims. The analysis prompt instructs the model not to invent unsupported numerical values.

## Development Commands

### Frontend

Run these commands from `frontend/`:

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

### Backend

Run the backend from `backend/` with the project virtual environment activated:

```bash
python -m uvicorn app.main:app --reload
```

## Troubleshooting

### Frontend says the backend is disconnected

1. Confirm the backend terminal is running.
2. Open http://127.0.0.1:8000/api/health.
3. Confirm the frontend is running at http://localhost:5173.
4. Check that the backend CORS configuration allows the frontend origin.

### Missing API key

Confirm that `backend/.env` exists and contains both `GOOGLE_API_KEY` and `TAVILY_API_KEY`. Restart the backend after changing environment variables.

### Research request fails

- Check the backend terminal for the detailed error.
- Confirm both API keys are valid and have available quota.
- Check internet connectivity and third-party service status.
- Review the API response in the browser's Network panel.

### PowerShell does not activate the virtual environment

Use Command Prompt and run:

```bat
.venv\Scripts\activate.bat
```

## Future Improvements

Potential next steps include server-side user accounts, database-backed report storage, configurable deployment URLs, automated backend tests, and production deployment.

## License

No license file was present in the supplied project archive. Add a license (for example, MIT) only if you intend to make the project open source under those terms.
