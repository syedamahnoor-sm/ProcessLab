import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import { formatAnswer } from './format.js'

export default function ChallengeFeedback({ attempt, feedback, onRetry, onClose }) {
  if (!attempt || !feedback) return null
  return <Card title={attempt.isCorrect ? 'Correct answer' : 'Incorrect answer'} className="challenge-feedback">
    <p role="status" tabIndex={-1} id="challenge-feedback-status" className={attempt.isCorrect ? 'challenge-correct' : 'challenge-incorrect'}>
      {attempt.isCorrect ? 'Correct' : 'Incorrect'} · {attempt.score} of {attempt.maxScore} points earned
    </p>
    <dl className="challenge-feedback-facts">
      <div><dt>Your submitted answer</dt><dd>{formatAnswer(attempt.submittedAnswer)}</dd></div>
      <div><dt>Correct or representative answer</dt><dd>{formatAnswer(feedback.correctAnswer)}</dd></div>
    </dl>
    <p>{feedback.explanation}</p>
    <div className="table-scroll" role="region" tabIndex={0} aria-label="Solution steps">
      <table><caption>Step-by-step solution</caption><thead><tr><th scope="col">Step</th><th scope="col">What happens</th></tr></thead>
        <tbody>{feedback.steps.map((step, index) => <tr key={index}><th scope="row">{index + 1}</th><td>{step}</td></tr>)}</tbody></table>
    </div>
    <div className="challenge-answer-actions">
      {onRetry && <Button onClick={onRetry}>Try Again</Button>}
      {onClose && <Button className="button-secondary" onClick={onClose}>Close feedback</Button>}
      <Button to="/challenges" className="button-secondary">Back to Challenges</Button>
    </div>
  </Card>
}
