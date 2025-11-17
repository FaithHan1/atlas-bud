export default function Trips() {
  return (
    <>
      <h2>My Trips</h2>
      <table className="table">
        <thead>
          <tr>
            <th>City</th>
            <th>Country</th>
            <th>Date</th>
            <th>Notes</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Tokyo</td>
            <td>Japan</td>
            <td>2/11/2022</td>
            <td>Awesome!!</td>
            <td>
              <button>EDIT</button>
              <button>DELETE</button>
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}
