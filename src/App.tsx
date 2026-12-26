import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import AppShell from './components/layout/AppShell'
import { sections } from './content/sections'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import SectionPage from './pages/SectionPage'

// Content pages are split out so each one downloads only when opened.
const PracticePage = lazy(() => import('./pages/dsa/PracticePage'))
const ColdRecallPage = lazy(() => import('./pages/dsa/ColdRecallPage'))
const PlaybookPage = lazy(() => import('./pages/dsa/PlaybookPage'))
const PythonUtilsPage = lazy(() => import('./pages/dsa/PythonUtilsPage'))
const JavaUtilsPage = lazy(() => import('./pages/dsa/JavaUtilsPage'))
const CaseStudiesIndexPage = lazy(() => import('./pages/system-design/CaseStudiesIndexPage'))
const CaseStudyPage = lazy(() => import('./pages/system-design/CaseStudyPage'))
const WebRtcPage = lazy(() => import('./pages/system-design/WebRtcPage'))
const AiSystemsPage = lazy(() => import('./pages/system-design/AiSystemsPage'))
const AgenticDecisionPage = lazy(() => import('./pages/system-design/AgenticDecisionPage'))
const NetworkingNotePage = lazy(() => import('./pages/system-design/NetworkingNotePage'))
const LldNotePage = lazy(() => import('./pages/system-design/LldNotePage'))
const PagerNotePage = lazy(() => import('./pages/system-design/PagerNotePage'))
const ProjectDocPage = lazy(() => import('./pages/projects/ProjectDocPage'))
const SdDocPage = lazy(() => import('./pages/system-design/SdDocPage'))
const VoiceNotePage = lazy(() => import('./pages/system-design/VoiceNotePage'))
const PythonNotePage = lazy(() => import('./pages/python/PythonNotePage'))
const PythonDocPage = lazy(() => import('./pages/python/PythonDocPage'))
const PromptNotePage = lazy(() => import('./pages/ai-ml/PromptNotePage'))
const LlmNotePage = lazy(() => import('./pages/ai-ml/LlmNotePage'))
const AgentNotePage = lazy(() => import('./pages/ai-ml/AgentNotePage'))
const RagNotePage = lazy(() => import('./pages/ai-ml/RagNotePage'))
const MlNotePage = lazy(() => import('./pages/ai-ml/MlNotePage'))
const DlNotePage = lazy(() => import('./pages/ai-ml/DlNotePage'))
const EvalsNotePage = lazy(() => import('./pages/ai-ml/EvalsNotePage'))
const NlpNotePage = lazy(() => import('./pages/ai-ml/NlpNotePage'))
const JavaNotePage = lazy(() => import('./pages/java/JavaNotePage'))
const SpringNotePage = lazy(() => import('./pages/spring/SpringNotePage'))
const FastApiNotePage = lazy(() => import('./pages/fastapi/FastApiNotePage'))
const DbmsNotePage = lazy(() => import('./pages/dbms/DbmsNotePage'))
const DevOpsNotePage = lazy(() => import('./pages/devops/DevOpsNotePage'))
const JavaScriptNotePage = lazy(() => import('./pages/javascript/JavaScriptNotePage'))
const ReactNotePage = lazy(() => import('./pages/react/ReactNotePage'))
const GameDayRecallPage = lazy(() => import('./pages/game-day/GameDayRecallPage'))
const GameDayDocPage = lazy(() => import('./pages/game-day/GameDayDocPage'))
const GameDayIndustryPage = lazy(() => import('./pages/game-day/GameDayIndustryPage'))
const AiCodingDocPage = lazy(() => import('./pages/ai-coding/AiCodingDocPage'))

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          {sections.map((s) => (
            <Route key={s.id} path={s.path} element={<SectionPage />} />
          ))}
          <Route path="dsa/practice" element={<PracticePage />} />
          <Route path="dsa/cold-recall" element={<ColdRecallPage />} />
          <Route path="dsa/playbook" element={<PlaybookPage />} />
          <Route path="dsa/python-utils" element={<PythonUtilsPage />} />
          <Route path="dsa/java-utils" element={<JavaUtilsPage />} />
          <Route path="system-design/case-studies" element={<CaseStudiesIndexPage />} />
          <Route path="system-design/case-studies/:slug" element={<CaseStudyPage />} />
          <Route path="system-design/webrtc" element={<WebRtcPage />} />
          <Route path="system-design/ai-systems/:slug" element={<AiSystemsPage />} />
          <Route path="system-design/agentic-design/:slug" element={<AgenticDecisionPage />} />
          <Route path="system-design/networking/:slug" element={<NetworkingNotePage />} />
          <Route path="system-design/lld/:slug" element={<LldNotePage />} />
          <Route path="system-design/pagers/:slug" element={<PagerNotePage />} />
          <Route path="projects/utkarsh/:slug" element={<ProjectDocPage />} />
          <Route path="system-design/docs/:slug" element={<SdDocPage />} />
          <Route path="system-design/voice/:slug" element={<VoiceNotePage />} />
          <Route path="python/snippet-questions" element={<PythonDocPage slug="snippet-questions" />} />
          <Route path="java/snippet-questions" element={<PythonDocPage lang="java" slug="snippet-questions" />} />
          <Route path="java/section-map" element={<PythonDocPage lang="java" slug="section-map" />} />
          <Route path="java/:slug" element={<JavaNotePage />} />
          <Route path="spring/section-map" element={<PythonDocPage lang="spring" slug="section-map" />} />
          <Route path="spring/:slug" element={<SpringNotePage />} />
          <Route path="fastapi/section-map" element={<PythonDocPage lang="fastapi" slug="section-map" />} />
          <Route path="fastapi/:slug" element={<FastApiNotePage />} />
          <Route path="dbms/section-map" element={<PythonDocPage lang="dbms" slug="section-map" />} />
          <Route path="dbms/:slug" element={<DbmsNotePage />} />
          <Route path="devops/section-map" element={<PythonDocPage lang="devops" slug="section-map" />} />
          <Route path="devops/:slug" element={<DevOpsNotePage />} />
          <Route path="javascript/section-map" element={<PythonDocPage lang="javascript" slug="section-map" />} />
          <Route path="javascript/tricky-snippets" element={<PythonDocPage lang="javascript" slug="tricky-snippets" />} />
          <Route path="javascript/question-map" element={<PythonDocPage lang="javascript" slug="question-map" />} />
          <Route path="javascript/:slug" element={<JavaScriptNotePage />} />
          <Route path="react/section-map" element={<PythonDocPage lang="react" slug="section-map" />} />
          <Route path="react/:slug" element={<ReactNotePage />} />
          <Route path="python/:slug" element={<PythonNotePage />} />
          <Route path="ai-ml/prompt-engineering/:slug" element={<PromptNotePage />} />
          <Route path="ai-ml/llm-production/:slug" element={<LlmNotePage />} />
          <Route path="ai-ml/agentic-ai/:slug" element={<AgentNotePage />} />
          <Route path="ai-ml/rag/:slug" element={<RagNotePage />} />
          <Route path="ai-ml/machine-learning/:slug" element={<MlNotePage />} />
          <Route path="ai-ml/deep-learning/:slug" element={<DlNotePage />} />
          <Route path="ai-ml/llm-evals/:slug" element={<EvalsNotePage />} />
          <Route path="ai-ml/nlp-classical/:slug" element={<NlpNotePage />} />
          <Route path="game-day/industry" element={<GameDayIndustryPage />} />
          <Route path="game-day/recall/:slug" element={<GameDayRecallPage />} />
          <Route path="game-day/:slug" element={<GameDayDocPage />} />
          <Route path="ai-coding/:slug" element={<AiCodingDocPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
