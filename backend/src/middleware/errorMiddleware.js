export const notFound = (req,res)=>res.status(404).json({message:'API route not found.'});

export const handleError = (e, req, res, next) => {

  if (e.code === 11000) {
    console.error("MongoDB duplicate key:", {
      route: req.originalUrl,
      keyPattern: e.keyPattern
    });

    if (
      req.path.includes("/auth/register") &&
      e.keyPattern?.email
    ) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    if (
      req.path.includes("/leases") &&
      e.keyPattern?.land &&
      e.keyPattern?.farmer
    ) {
      return res.status(409).json({
        message: "A pending lease request already exists."
      });
    }

    return res.status(409).json({
      message: "A database uniqueness conflict occurred. Check the backend terminal."
    });
  }

  if (
    e.name === "ValidationError" ||
    e.name === "CastError"
  ) {
    return res.status(400).json({
      message: e.message
    });
  }

  const status = e.status || 500;

  if (status >= 500) {
    console.error(e);
  }

  res.status(status).json({
    message:
      status >= 500
        ? "Internal server error."
        : e.message
  });
};
