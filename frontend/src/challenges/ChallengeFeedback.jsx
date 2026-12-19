import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import { formatAnswer } from './format.js'

export default function ChallengeFeedback({ attempt, feedback, onRetry, onClose }) {
  if (!attempt || !feedback) return null
  return <Card title={attempt.isCorrect ? 'Correct answer' : 'Incorrect answer'} className="challenge-feedback">
    <p role="status" tabIndex={-1} id="challenge-feedback-status" className={'feedback-banner ' + (attempt.isCorrect ? 'challenge-correct' : 'challenge-incorrect')}>
      <Icon name={attempt.isCorrect ? 'check' : 'x'} size={20} />
      <span>{attempt.isCorrect ? 'Correct' : 'Incorrect'} · <span className="num">{attempt.score} of {attempt.maxScore}</span> points earned</span>
    </p>
    <dl className="challenge-feedback-facts">
      <div data-correct={attempt.isCorrect}><dt>Your submitted answer</dt><dd>{formatAnswer(attempt.submittedAnswer)}</dd></div>
      <div><dt>Correct or representative answer</dt><dd>{formatAnswer(feedback.correctAnswer)}</dd></div>
    </dl>
    <p className="card-copy">{feedback.explanation}</p>
    <h3 className="kicker mt-4">Step-by-step solution</h3>
    <ol className="solution-steps" aria-label="Solution steps">
      {feedback.steps.map((step, index) => <li key={index}><span className="solution-number num" aria-hidden="true">{index + 1}</span><p>{step}</p></li>)}
    </ol>
    <div className="challenge-answer-actions">
      {onRetry && <Button className="button-accent" onClick={onRetry}><Icon name="refresh" size={16} />Try Again</Button>}
      {onClose && <Button className="button-secondary" onClick={onClose}>Close feedback</Button>}
      <Button to="/challenges" className="button-ghost">Back to Challenges</Button>
    </div>
  </Card>
}
