import { Link } from "react-router-dom";

function Login() {
  return (
    <div className="flex min-h-dvh">
      <div className="flex w-full items-center justify-center px-6 pb-10 pt-20 md:w-2/5 md:p-8">
        <Link
          to="/"
          className="absolute left-4 top-4 z-10 p-2 hover:text-gray-500"
        >
          ← Back
        </Link>

        <div className="flex w-full max-w-sm flex-col gap-8">
          <h3 className="text-4xl md:text-5xl">Login</h3>

          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="username" className="text-sm">Username</label>
              <input
                id="username"
                type="text"
                placeholder="Enter a username..."
                className="w-full rounded-lg bg-gray-100 px-4 py-3 text-base text-black outline-none transition placeholder:text-gray-400 hover:bg-gray-200 focus:bg-white focus:ring-2 focus:ring-gray-400"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-sm">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter a password..."
                className="w-full rounded-lg bg-gray-100 px-4 py-3 text-base text-black outline-none transition placeholder:text-gray-400 hover:bg-gray-200 focus:bg-white focus:ring-2 focus:ring-gray-400"
              />
            </div>
          </div>

          <button className="w-full rounded-lg bg-gray-900 py-3 text-white transition hover:bg-gray-700 active:scale-[0.98]">
            Login
          </button>

          <p className="text-gray-500">
            Don't have an account?{" "}
            <a href="#" className="text-gray-900 underline underline-offset-4 hover:text-gray-600">
              Sign up
            </a>
          </p>
        </div>
      </div>

      <div className="relative hidden md:block md:w-3/5">
        <img
          src="https://media.posterstore.com/site_images/69733669233d52fac95e68d0_1552420643_PS53629-5.jpg"
          alt="Background"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    </div>
  )
}

export default Login