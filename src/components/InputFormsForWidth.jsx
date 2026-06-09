const InputFormsForWidth = ({ value, onChange }) => {
  return (
    <div>
      <form className="form_">
        <div className="form_group">
          <label htmlFor="width" className="form_label">Width</label>
          <input
            type="number"
            id="width"
            name="width"
            className="form_input"
            value={value ?? ''}      // connect to parent
            onChange={onChange}      // update parent
          />
        </div>
      </form>
    </div>
  );
};

export default InputFormsForWidth;
