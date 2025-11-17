export default function Friends() {
  return (
    <>
      <h2>Friends</h2>

      <table className="table">
        <thead>
          <tr>
            <th>Profile Pic</th>
            <th>Name</th>
            <th>View Profile</th>
            <th>Remove Friend</th>
          </tr>
        </thead>

        <tbody>
          <tr>
            <td>🙂</td>
            <td>friend_1</td>
            <td>
              <button>VIEW</button>
            </td>
            <td>
              <button>DELETE</button>
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}
