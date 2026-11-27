import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { EmailEditor } from './editor/editor';
import { SequenceBoard } from './flow';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<EmailEditor />} />
        <Route path="/flow" element={<SequenceBoard />} />
      </Routes>
    </BrowserRouter>
  );
}
