using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace API.Common
{
    public class Response<T>
    {

        public bool IsSuccess { get; set; }
        public T Data { get; }
        public string? Message { get; set; }
        public string? Error { get; set; }
        public Response(T data, bool isSuccess, string? message = null, string? error = null)
        {
            Data = data;
            IsSuccess = isSuccess;
            Message = message;
            Error = error;
        }
        public static Response<T> Success(T data, string? message = "") => new
            (data, true, null, message);


        public static Response<T> Failure(string? error, T data = default!, string? message = "") =>  new
            (data, false, message, error);

    }
}