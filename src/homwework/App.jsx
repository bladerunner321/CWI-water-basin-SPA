import { useState } from 'react'

/** Reusable button with readable props */
const Button = ({ onClick, label }) => (
  <button onClick={onClick}>{label}</button>
)

/** One row in the statistics table */
const StatisticRow = ({ label, value }) => (
  <tr>
    <td>{label}</td>
    <td>{value}</td>
  </tr>
)

/** Pure helper functions keep math out of JSX */
const getTotal = (g, n, b) => g + n + b
const getAverage = (g, n, b) => {
  const total = getTotal(g, n, b)
  return total === 0 ? 0 : (g * 1 + n * 0 + b * -1) / total
}
const getPositivePct = (g, n, b) => {
  const total = getTotal(g, n, b)
  return total === 0 ? 0 : (g / total) * 100
}

/** Only responsible for showing stats (no state here) */
const Statistics = ({ good, neutral, bad }) => {
  const total = getTotal(good, neutral, bad)

  // As required in 1.9
  if (total === 0) return <p>No feedback given</p>

  const average = getAverage(good, neutral, bad)
  const positivePct = getPositivePct(good, neutral, bad)

  // 1.11: Present in an HTML table
  return (
    <table>
      <tbody>
        <StatisticRow label="good" value={good} />
        <StatisticRow label="neutral" value={neutral} />
        <StatisticRow label="bad" value={bad} />
        <StatisticRow label="all" value={total} />
