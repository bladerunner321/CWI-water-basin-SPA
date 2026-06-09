const InputFormsForHeight = ({ value, onChange }) => {
  return (
    <div>
      <form className="form_">
        <div className="form_group">
          <label htmlFor="height" className="form_label">Height</label>
          <input
            type="number"
            id="height"
            name="height"
            className="form_input"
            value={value ?? ''}      // connect to parent
            onChange={onChange}      // update parent
          />
        </div>
      </form>
    </div>
  );
};

export default InputFormsForHeight;
