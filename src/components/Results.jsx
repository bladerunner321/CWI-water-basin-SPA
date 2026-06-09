// components/Results.jsx
const Results = ({ area }) => {
  return (
    <section
      id="results"
      style={{
        marginTop: '2rem',
        textAlign: 'center',
        color: 'blue',
        fontWeight: 'bold',
      }}
    >
      <h3>Results</h3>
      {area === null ? (
        <p>Enter values and press Calculate</p>
      ) : isNaN(area) ? (
        <p>{area}</p>
      ) : (
        <p className="result-value">Calculated Area: {area}</p>

      )}
    </section>
  );
};

export default Results;
